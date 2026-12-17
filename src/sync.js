// Cloud sync: sends changes made on this device to Supabase
import { db } from "./db";
import { supabase } from "./supabase";

// --- Convert app format (camelCase) to cloud format (snake_case) ---
const projectToCloud = (p, userId) => ({
  user_id: userId,
  id: p.id,
  name: p.name,
  code: p.code || null,
  location: p.location || null,
  start_date: p.startDate || null,
  end_date: p.endDate || null,
  archived_at: p.archivedAt ? new Date(p.archivedAt).toISOString() : null,
  created_at: new Date(p.createdAt || 0).toISOString(),
  updated_at: new Date(p.updatedAt || Date.now()).toISOString(),
});

const reportToCloud = (r, userId) => ({
  user_id: userId,
  id: r.id,
  project_id: r.projectId,
  title: r.title,
  date: r.date,
  weather: r.weather || null,
  bullets: r.bullets || "",
  draft: !!r.draft,
  prep_by: r.prepBy || null,
  // Only the photo's ID, caption, and cloud location — not the image itself
  photos: (r.photos || []).map(({ id, caption, path }) => ({ id, caption, path })),
  updated_at: new Date(r.updatedAt || Date.now()).toISOString(),
});

// Mark a record as synced, but only if it wasn't edited again during the sync
async function markClean(table, record) {
  await db[table]
    .where("id").equals(record.id)
    .and((x) => x.updatedAt === record.updatedAt)
    .modify({ dirty: 0 });
}

// Turn a saved photo (stored as text) back into an image file
async function dataUrlToBlob(dataUrl) {
  const res = await fetch(dataUrl);
  return await res.blob();
}

// Upload this report's photos that aren't in the cloud yet
async function uploadReportPhotos(report, userId) {
  let changed = false;
  const photos = [];
  for (const photo of report.photos || []) {
    // Already uploaded (has a cloud path) or nothing to upload
    if (photo.path || !photo.url) {
      photos.push(photo);
      continue;
    }
    const path = `${userId}/${report.id}/${photo.id}.jpg`;
    const blob = await dataUrlToBlob(photo.url);
    const { error } = await supabase.storage
      .from("photos")
      .upload(path, blob, { contentType: "image/jpeg", upsert: true });
    if (error) throw error;
    photos.push({ ...photo, path });
    changed = true;
  }
  // Remember on this device where each photo is stored in the cloud
  if (changed) await db.reports.update(report.id, { photos });
  return { ...report, photos };
}

// Delete photo files in a report's cloud folder, except the ones to keep
async function removeReportFiles(userId, reportId, keepNames = []) {
  const folder = `${userId}/${reportId}`;
  const { data: files, error } = await supabase.storage.from("photos").list(folder);
  if (error) throw error;
  const toRemove = (files || [])
    .filter((f) => !keepNames.includes(f.name))
    .map((f) => `${folder}/${f.name}`);
  if (toRemove.length > 0) {
    const { error: removeError } = await supabase.storage.from("photos").remove(toRemove);
    if (removeError) throw removeError;
  }
}

// --- Send all local changes to the cloud ---
export async function pushChanges(userId) {
  const dirtyReports = await db.reports.where("dirty").equals(1).toArray();

  // 1. Projects first (the cloud needs a report's project to exist before the report)
  const neededProjectIds = new Set(dirtyReports.map((r) => r.projectId));
  const allProjects = await db.projects.toArray();
  const projectsToPush = allProjects.filter((p) => p.dirty === 1 || neededProjectIds.has(p.id));

  if (projectsToPush.length > 0) {
    const { error } = await supabase.from("projects").upsert(projectsToPush.map((p) => projectToCloud(p, userId)));
    if (error) throw error;
    for (const p of projectsToPush) await markClean("projects", p);
  }

  // 2. Reports, one at a time (photos can make them large)
  for (const r of dirtyReports) {
    const withPaths = await uploadReportPhotos(r, userId);
    const { error } = await supabase.from("reports").upsert(reportToCloud(withPaths, userId));
    if (error) throw error;
    // Remove files for photos that were taken out of this report
    const keep = withPaths.photos.filter((p) => p.path).map((p) => p.path.split("/").pop());
    await removeReportFiles(userId, r.id, keep);
    await markClean("reports", r);
  }

  // 3. Profile
  const profile = await db.profile.get("me");
  if (profile?.dirty === 1) {
    const { error } = await supabase.from("profiles").upsert({
      user_id: userId,
      name: profile.name,
      company: profile.company,
      role: profile.role,
      ai_consent_at: profile.aiConsentAt ? new Date(profile.aiConsentAt).toISOString() : null,
      updated_at: new Date(profile.updatedAt || Date.now()).toISOString(),
    });
    if (error) throw error;
    await db.profile.where("id").equals("me").and((x) => x.updatedAt === profile.updatedAt).modify({ dirty: 0 });
  }

  // 4. Deletions made on this device (and their photo files)
  const deletions = await db.deletions.toArray();
  for (const d of deletions) {
    if (d.table === "reports") {
      await removeReportFiles(userId, d.id);
    } else if (d.table === "projects") {
      // Find the project's reports in the cloud first, so their photos can be removed
      const { data: projectReports, error: listError } = await supabase
        .from("reports").select("id").eq("user_id", userId).eq("project_id", d.id);
      if (listError) throw listError;
      for (const pr of projectReports) await removeReportFiles(userId, pr.id);
    }
    const { error } = await supabase.from(d.table).delete().eq("user_id", userId).eq("id", d.id);
    if (error) throw error;
    await db.deletions.delete(d.key);
  }
}
// --- Convert cloud format back to app format ---
const projectFromCloud = (p) => ({
  id: p.id,
  name: p.name,
  code: p.code || "",
  location: p.location || "",
  startDate: p.start_date || "",
  endDate: p.end_date || "",
  archivedAt: p.archived_at ? Date.parse(p.archived_at) : null,
  createdAt: Date.parse(p.created_at),
  updatedAt: Date.parse(p.updated_at),
  dirty: 0,
});

const reportFromCloud = (r) => ({
  id: r.id,
  projectId: r.project_id,
  title: r.title,
  date: r.date,
  weather: r.weather || "",
  bullets: r.bullets || "",
  draft: !!r.draft,
  prepBy: r.prep_by || "",
  photos: r.photos || [],
  updatedAt: Date.parse(r.updated_at),
  dirty: 0,
});

// Turn a downloaded image file into text the app can store and show offline
function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// Download the photos this device doesn't have yet
async function downloadReportPhotos(report, localReport) {
  const localPhotos = new Map((localReport?.photos || []).map((p) => [p.id, p]));
  const photos = [];
  for (const photo of report.photos) {
    // Older reports: the image is still inside the report itself
    if (photo.url) {
      photos.push(photo);
      continue;
    }
    // Already on this device: reuse it, no download needed
    const local = localPhotos.get(photo.id);
    if (local?.url) {
      photos.push({ ...photo, url: local.url });
      continue;
    }
    // New photo: download it from Storage
    if (!photo.path) continue;
    const { data, error } = await supabase.storage.from("photos").download(photo.path);
    if (error) throw error;
    photos.push({ ...photo, url: await blobToDataUrl(data) });
  }
  return { ...report, photos };
}

// --- Receive changes from the cloud (made on other devices) ---
export async function pullChanges() {
  // 1. Profile
  const { data: cloudProfile, error: profileError } = await supabase.from("profiles").select("*").maybeSingle();
  if (profileError) throw profileError;
  const localProfile = await db.profile.get("me");
  if (cloudProfile && localProfile?.dirty !== 1 &&
    (localProfile?.updatedAt || 0) < Date.parse(cloudProfile.updated_at)) {
    await db.profile.put({
      id: "me",
      name: cloudProfile.name,
      company: cloudProfile.company,
      role: cloudProfile.role,
      aiConsentAt: cloudProfile.ai_consent_at ? Date.parse(cloudProfile.ai_consent_at) : null,
      updatedAt: Date.parse(cloudProfile.updated_at),
      dirty: 0,
    });
  }

  // 2. Projects
  const { data: cloudProjects, error: projectsError } = await supabase.from("projects").select("*");
  if (projectsError) throw projectsError;

  for (const cp of cloudProjects) {
    const local = await db.projects.get(cp.id);
    if (local?.dirty === 1) continue; // local edit wins until it's sent
    if (!local || (local.updatedAt || 0) < Date.parse(cp.updated_at)) {
      await db.projects.put(projectFromCloud(cp));
    }
  }

  // 3. Reports: first get just IDs and dates (small), then download only what's new
  const { data: cloudList, error: listError } = await supabase.from("reports").select("id, updated_at");
  if (listError) throw listError;

  for (const cr of cloudList) {
    const local = await db.reports.get(cr.id);
    if (local?.dirty === 1) continue;
    if (!local || (local.updatedAt || 0) < Date.parse(cr.updated_at)) {
      const { data, error } = await supabase.from("reports").select("*").eq("id", cr.id).single();
      if (error) throw error;
      const incoming = await downloadReportPhotos(reportFromCloud(data), local);
      await db.reports.put(incoming);
    }
  }

  // 4. Remove things that were deleted on another device
  const cloudProjectIds = new Set(cloudProjects.map((p) => p.id));
  const cloudReportIds = new Set(cloudList.map((r) => r.id));
  await db.reports.filter((r) => r.dirty !== 1 && !cloudReportIds.has(r.id)).delete();
  await db.projects.filter((p) => p.dirty !== 1 && !cloudProjectIds.has(p.id)).delete();
}

// --- Full sync: send first, then receive ---
export async function syncAll(userId) {
  await pushChanges(userId);
  await pullChanges();
}

// --- Free trial: is this user a tester/paying customer, and which reports count toward the trial? ---
export async function fetchTrialStatus() {
  const { data: plan, error: planError } = await supabase.from("user_plans").select("plan, stripe_customer_id").maybeSingle();
  if (planError) throw planError;
  const { data: usage, error: usageError } = await supabase.from("report_usage").select("report_id");
  if (usageError) throw usageError;
  const status = {
    fullAccess: !!plan,
    subscribed: !!plan?.stripe_customer_id, // has a Stripe subscription (shows "Manage subscription")
    usedIds: usage.map((u) => u.report_id),
  };
  await db.meta.put({ key: "trial", ...status }); // saved on the phone, so it works offline
  return status;
}

// Wipe all local data (used on sign-out, account deletion, and user switch)
export async function clearLocalData() {
  await db.transaction("rw", db.reports, db.projects, db.profile, db.deletions, async () => {
    await db.reports.clear();
    await db.projects.clear();
    await db.profile.clear();
    await db.deletions.clear();
  });
  await db.meta.delete("trial");
  await db.meta.delete("owner");
}

// Make sure the data on this device belongs to the signed-in user.
// Returns true if old data was cleared (the app should reload).
export async function ensureLocalOwner(userId) {
  const owner = await db.meta.get("owner");
  if (owner?.userId === userId) return false; // same user, nothing to do

  if (!owner) {
    // First time this check runs on this device: keep data if it's empty or has unsent changes
    const hasData = (await db.projects.count()) + (await db.reports.count()) > 0;
    if (!hasData || (await countUnsent()) > 0) {
      await db.meta.put({ key: "owner", userId });
      return false;
    }
  }

  await clearLocalData(); // a different user's data: wipe it
  await db.meta.put({ key: "owner", userId });
  return true;
}

export async function countUnsent() {
  const profile = await db.profile.get("me");
  return (
    (await db.reports.where("dirty").equals(1).count()) +
    (await db.projects.where("dirty").equals(1).count()) +
    (await db.deletions.count()) +
    (profile?.dirty === 1 ? 1 : 0)
  );
}
