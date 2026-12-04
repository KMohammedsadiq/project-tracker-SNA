import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { isMongoMode } from '../config/db.js';
import { User } from '../models/User.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';

const memoryStore = {
  users: [],
  projects: [],
  tasks: []
};

let adminSeedPromise = null;
let indexesSynced = false;

function normalizeId(doc) {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  plain._id = String(plain._id);
  if (plain.projectId) {
    plain.projectId = String(plain.projectId);
  }
  if (plain.createdBy) {
    plain.createdBy = String(plain.createdBy);
  }
  if (Array.isArray(plain.attachments)) {
    plain.attachments = plain.attachments.map((att) => ({
      ...att,
      _id: String(att._id),
      uploadedBy: att.uploadedBy ? String(att.uploadedBy) : undefined
    }));
  }
  if (Array.isArray(plain.links)) {
    plain.links = plain.links.map((lnk) => ({
      ...lnk,
      ...(lnk._id ? { _id: String(lnk._id) } : {})
    }));
  }
  return plain;
}

function sanitizeUser(user) {
  if (!user) return null;
  const normalized = normalizeId(user);
  delete normalized.password;
  return normalized;
}

function buildSummary(tasks) {
  const totalTasks = tasks.length;
  const todoCount = tasks.filter((t) => t.status === 'To Do').length;
  const inProgressCount = tasks.filter((t) => t.status === 'In Progress').length;
  const blockedCount = tasks.filter((t) => t.status === 'Blocked').length;
  const doneCount = tasks.filter((t) => t.status === 'Done').length;
  const completionPercentage =
    totalTasks === 0 ? 0 : Math.round((doneCount / totalTasks) * 100);

  return {
    totalTasks,
    todoCount,
    inProgressCount,
    blockedCount,
    doneCount,
    completionPercentage
  };
}

function deriveBaseCode(name) {
  const words = String(name || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return 'PRJ';
  if (words.length === 1) {
    return words[0].slice(0, 4);
  }
  const initials = words.map((w) => w[0]).join('').slice(0, 5);
  return initials.length >= 2 ? initials : words[0].slice(0, 4);
}

async function generateUniqueCode(name, createdBy) {
  const base = deriveBaseCode(name);

  if (isMongoMode()) {
    let candidate = base;
    let suffix = 2;
    while (await Project.exists({ createdBy, code: candidate })) {
      const prefix = base.slice(0, Math.max(1, 10 - String(suffix).length));
      candidate = `${prefix}${suffix}`;
      suffix += 1;
    }
    return candidate;
  }

  let candidate = base;
  let suffix = 2;
  while (
    memoryStore.projects.some(
      (p) => p.createdBy === String(createdBy) && p.code === candidate
    )
  ) {
    const prefix = base.slice(0, Math.max(1, 10 - String(suffix).length));
    candidate = `${prefix}${suffix}`;
    suffix += 1;
  }
  return candidate;
}

async function syncLegacyIndexesOnce() {
  if (indexesSynced || !isMongoMode()) return;
  indexesSynced = true;
  try {
    const projectIndexes = await Project.collection.indexes();
    if (projectIndexes.some((idx) => idx.name === 'code_1')) {
      await Project.collection.dropIndex('code_1');
    }
  } catch {
  }
  try {
    const taskIndexes = await Task.collection.indexes();
    if (taskIndexes.some((idx) => idx.name === 'key_1')) {
      await Task.collection.dropIndex('key_1');
    }
  } catch {
  }
  await Project.syncIndexes();
  await Task.syncIndexes();
}

export async function ensureAdminSeeded() {
  if (adminSeedPromise) {
    return adminSeedPromise;
  }

  adminSeedPromise = (async () => {
    const adminEmail = (process.env.ADMIN_EMAIL || 'sna2care@gmail.com')
      .trim()
      .toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'sna@1234';

    if (isMongoMode()) {
      await syncLegacyIndexesOnce();
      const existing = await User.findOne({ email: adminEmail });
      if (!existing) {
        const hashedPassword = await bcrypt.hash(adminPassword, 10);
        await User.create({
          name: 'System Admin',
          email: adminEmail,
          password: hashedPassword,
          role: 'admin',
          isActive: true
        });
      }
      return;
    }

    const existing = memoryStore.users.find((u) => u.email === adminEmail);
    if (!existing) {
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      const now = new Date().toISOString();
      memoryStore.users.push({
        _id: crypto.randomUUID(),
        name: 'System Admin',
        email: adminEmail,
        password: hashedPassword,
        role: 'admin',
        isActive: true,
        createdAt: now,
        updatedAt: now
      });
    }
  })().catch((error) => {
    adminSeedPromise = null;
    throw error;
  });

  return adminSeedPromise;
}

export async function createDeveloperUser({ name, email, password }) {
  await ensureAdminSeeded();
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const rawPassword = String(password || '');

  if (!cleanName || !cleanEmail || rawPassword.length < 6) {
    const err = new Error('Name, valid email, and password (min 6 characters) are required');
    err.statusCode = 400;
    throw err;
  }

  const hashedPassword = await bcrypt.hash(rawPassword, 10);

  if (isMongoMode()) {
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      const err = new Error('An account with this email already exists');
      err.statusCode = 409;
      throw err;
    }
    const created = await User.create({
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
      role: 'developer',
      isActive: true
    });
    return sanitizeUser(created);
  }

  const exists = memoryStore.users.some((u) => u.email === cleanEmail);
  if (exists) {
    const err = new Error('An account with this email already exists');
    err.statusCode = 409;
    throw err;
  }

  const now = new Date().toISOString();
  const user = {
    _id: crypto.randomUUID(),
    name: cleanName,
    email: cleanEmail,
    password: hashedPassword,
    role: 'developer',
    isActive: true,
    createdAt: now,
    updatedAt: now
  };
  memoryStore.users.push(user);
  return sanitizeUser(user);
}

export async function findUserByEmail(email) {
  await ensureAdminSeeded();
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (isMongoMode()) {
    const user = await User.findOne({ email: cleanEmail }).lean();
    return normalizeId(user);
  }
  return memoryStore.users.find((u) => u.email === cleanEmail) || null;
}

export async function findUserById(id) {
  await ensureAdminSeeded();
  if (!id) return null;
  if (isMongoMode()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const user = await User.findById(id).lean();
    return normalizeId(user);
  }
  return memoryStore.users.find((u) => u._id === String(id)) || null;
}

export async function listUsers() {
  await ensureAdminSeeded();
  if (isMongoMode()) {
    const users = await User.find().select('-password').sort({ createdAt: -1 }).lean();
    return users.map(normalizeId);
  }
  return [...memoryStore.users]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(sanitizeUser);
}

export async function listDevelopers() {
  await ensureAdminSeeded();
  if (isMongoMode()) {
    const developers = await User.find({ role: 'developer' })
      .select('_id name email isActive')
      .sort({ name: 1 })
      .lean();
    return developers.map(normalizeId);
  }
  return memoryStore.users
    .filter((u) => u.role === 'developer')
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((u) => ({
      _id: u._id,
      name: u.name,
      email: u.email,
      isActive: u.isActive
    }));
}

export async function updateUserRole(targetId, role, actingAdminId) {
  await ensureAdminSeeded();
  if (!['developer', 'manager'].includes(role)) {
    const err = new Error('Role must be either developer or manager');
    err.statusCode = 400;
    throw err;
  }
  if (String(targetId) === String(actingAdminId)) {
    const err = new Error('Cannot change your own administrator role');
    err.statusCode = 400;
    throw err;
  }

  if (isMongoMode()) {
    const target = await User.findById(targetId);
    if (!target) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }
    if (target.role === 'admin') {
      const err = new Error('Cannot reassign an administrator account');
      err.statusCode = 400;
      throw err;
    }
    target.role = role;
    await target.save();
    return sanitizeUser(target);
  }

  const target = memoryStore.users.find((u) => u._id === String(targetId));
  if (!target) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }
  if (target.role === 'admin') {
    const err = new Error('Cannot reassign an administrator account');
    err.statusCode = 400;
    throw err;
  }
  target.role = role;
  target.updatedAt = new Date().toISOString();
  return sanitizeUser(target);
}

export async function updateUserStatus(targetId, isActive, actingAdminId) {
  await ensureAdminSeeded();
  if (typeof isActive !== 'boolean') {
    const err = new Error('isActive boolean is required');
    err.statusCode = 400;
    throw err;
  }
  if (String(targetId) === String(actingAdminId)) {
    const err = new Error('Cannot disable your own administrator account');
    err.statusCode = 400;
    throw err;
  }

  if (isMongoMode()) {
    const target = await User.findById(targetId);
    if (!target) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }
    target.isActive = isActive;
    await target.save();
    return sanitizeUser(target);
  }

  const target = memoryStore.users.find((u) => u._id === String(targetId));
  if (!target) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }
  target.isActive = isActive;
  target.updatedAt = new Date().toISOString();
  return sanitizeUser(target);
}

async function resolveOrCreateProjectByName(projectName, user) {
  const trimmedName = String(projectName || '').trim();
  if (!trimmedName) {
    const err = new Error('Project name is required');
    err.statusCode = 400;
    throw err;
  }

  const escaped = trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  if (isMongoMode()) {
    const existing = await Project.findOne({
      createdBy: user.userId,
      name: { $regex: new RegExp(`^${escaped}$`, 'i') }
    });
    if (existing) {
      return existing;
    }
    const code = await generateUniqueCode(trimmedName, user.userId);
    return Project.create({
      name: trimmedName,
      code,
      status: 'Active',
      taskCounter: 0,
      createdBy: user.userId,
      createdByName: user.name
    });
  }

  const existing = memoryStore.projects.find(
    (p) =>
      p.createdBy === String(user.userId) &&
      p.name.toLowerCase() === trimmedName.toLowerCase()
  );
  if (existing) {
    return existing;
  }

  const code = await generateUniqueCode(trimmedName, user.userId);
  const now = new Date().toISOString();
  const created = {
    _id: crypto.randomUUID(),
    name: trimmedName,
    code,
    status: 'Active',
    taskCounter: 0,
    createdBy: String(user.userId),
    createdByName: user.name,
    attachments: [],
    createdAt: now,
    updatedAt: now
  };
  memoryStore.projects.push(created);
  return created;
}

function buildScopeFilter(user, developerId) {
  if (user.role === 'developer') {
    return { createdBy: user.userId };
  }
  if (developerId && developerId !== 'all') {
    return { createdBy: developerId };
  }
  return {};
}

export async function seedIfEmpty() {
  await ensureAdminSeeded();
  return { seeded: false, message: 'Sample data seeding is disabled' };
}

export async function ensureSeeded() {
  await ensureAdminSeeded();
}

export async function listProjects({ user, developerId }) {
  const scopeFilter = buildScopeFilter(user, developerId);

  if (isMongoMode()) {
    if (scopeFilter.createdBy && !mongoose.Types.ObjectId.isValid(scopeFilter.createdBy)) {
      return [];
    }
    const mongoScope = scopeFilter.createdBy
      ? { createdBy: new mongoose.Types.ObjectId(scopeFilter.createdBy) }
      : {};

    const projects = await Project.find(mongoScope).sort({ createdAt: 1 }).lean();
    const taskCounts = await Task.aggregate([
      { $match: mongoScope },
      {
        $group: {
          _id: '$projectId',
          taskCount: { $sum: 1 },
          blockedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Blocked'] }, 1, 0] }
          }
        }
      }
    ]);
    const countMap = new Map(taskCounts.map((c) => [String(c._id), c]));
    return projects.map((p) => {
      const normalized = normalizeId(p);
      const stats = countMap.get(normalized._id) || { taskCount: 0, blockedCount: 0 };
      return {
        ...normalized,
        taskCount: stats.taskCount,
        blockedCount: stats.blockedCount
      };
    });
  }

  let filtered = [...memoryStore.projects];
  if (scopeFilter.createdBy) {
    filtered = filtered.filter((p) => p.createdBy === String(scopeFilter.createdBy));
  }

  return filtered.map((p) => {
    const projectTasks = memoryStore.tasks.filter((t) => t.projectId === p._id);
    return {
      ...p,
      taskCount: projectTasks.length,
      blockedCount: projectTasks.filter((t) => t.status === 'Blocked').length
    };
  });
}

export async function createProject({ name, code, status = 'Active' }, user) {
  const cleanName = String(name || '').trim();
  const cleanCode = code
    ? String(code)
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 10)
    : await generateUniqueCode(cleanName, user.userId);

  if (!cleanName || !cleanCode) {
    const err = new Error('Project name and valid alphanumeric code are required');
    err.statusCode = 400;
    throw err;
  }

  if (isMongoMode()) {
    const existing = await Project.findOne({ createdBy: user.userId, code: cleanCode });
    if (existing) {
      const err = new Error(`Project code "${cleanCode}" already exists in your workspace`);
      err.statusCode = 409;
      throw err;
    }

    const created = await Project.create({
      name: cleanName,
      code: cleanCode,
      status: ['Active', 'On Hold', 'Completed'].includes(status) ? status : 'Active',
      taskCounter: 0,
      createdBy: user.userId,
      createdByName: user.name
    });
    return { ...normalizeId(created), taskCount: 0, blockedCount: 0 };
  }

  const exists = memoryStore.projects.some(
    (p) => p.createdBy === String(user.userId) && p.code === cleanCode
  );
  if (exists) {
    const err = new Error(`Project code "${cleanCode}" already exists in your workspace`);
    err.statusCode = 409;
    throw err;
  }

  const now = new Date().toISOString();
  const project = {
    _id: crypto.randomUUID(),
    name: cleanName,
    code: cleanCode,
    status: ['Active', 'On Hold', 'Completed'].includes(status) ? status : 'Active',
    taskCounter: 0,
    createdBy: String(user.userId),
    createdByName: user.name,
    attachments: [],
    createdAt: now,
    updatedAt: now
  };
  memoryStore.projects.push(project);
  return { ...project, taskCount: 0, blockedCount: 0 };
}

export async function updateProject(id, updates, user) {
  const allowedUpdates = {};
  if (updates.name !== undefined) {
    const cleanName = String(updates.name).trim();
    if (!cleanName) {
      const err = new Error('Project name cannot be empty');
      err.statusCode = 400;
      throw err;
    }
    allowedUpdates.name = cleanName;
  }
  if (updates.status !== undefined) {
    if (!['Active', 'On Hold', 'Completed'].includes(updates.status)) {
      const err = new Error('Invalid project status');
      err.statusCode = 400;
      throw err;
    }
    allowedUpdates.status = updates.status;
  }

  if (isMongoMode()) {
    const project = await Project.findById(id);
    if (!project) {
      const err = new Error('Project not found');
      err.statusCode = 404;
      throw err;
    }
    if (String(project.createdBy) !== String(user.userId)) {
      const err = new Error('You can only edit your own projects');
      err.statusCode = 403;
      throw err;
    }

    Object.assign(project, allowedUpdates);
    await project.save();

    if (allowedUpdates.name) {
      await Task.updateMany(
        { projectId: project._id },
        { $set: { projectName: allowedUpdates.name } }
      );
    }

    const tasks = await Task.find({ projectId: project._id }).lean();
    return {
      ...normalizeId(project),
      taskCount: tasks.length,
      blockedCount: tasks.filter((t) => t.status === 'Blocked').length
    };
  }

  const project = memoryStore.projects.find((p) => p._id === String(id));
  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }
  if (project.createdBy !== String(user.userId)) {
    const err = new Error('You can only edit your own projects');
    err.statusCode = 403;
    throw err;
  }

  Object.assign(project, allowedUpdates, { updatedAt: new Date().toISOString() });

  if (allowedUpdates.name) {
    memoryStore.tasks.forEach((t) => {
      if (t.projectId === project._id) {
        t.projectName = allowedUpdates.name;
      }
    });
  }

  const projectTasks = memoryStore.tasks.filter((t) => t.projectId === project._id);
  return {
    ...normalizeId(project),
    taskCount: projectTasks.length,
    blockedCount: projectTasks.filter((t) => t.status === 'Blocked').length
  };
}

export async function addProjectAttachment(projectId, user, attachmentData) {
  const { fileName, fileUrl, publicId, fileType, fileSize } = attachmentData || {};
  if (!fileName || !fileUrl || !publicId || !fileType) {
    const err = new Error('fileName, fileUrl, publicId, and fileType are required');
    err.statusCode = 400;
    throw err;
  }

  if (isMongoMode()) {
    const project = await Project.findById(projectId);
    if (!project) {
      const err = new Error('Project not found');
      err.statusCode = 404;
      throw err;
    }
    if (String(project.createdBy) !== String(user.userId)) {
      const err = new Error('You can only attach files to your own projects');
      err.statusCode = 403;
      throw err;
    }

    project.attachments.push({
      fileName: String(fileName).trim(),
      fileUrl: String(fileUrl).trim(),
      publicId: String(publicId).trim(),
      fileType: String(fileType).trim(),
      fileSize: Number(fileSize) || 0,
      uploadedBy: user.userId,
      uploadedByName: user.name,
      uploadedAt: new Date()
    });
    await project.save();
    return normalizeId(project);
  }

  const project = memoryStore.projects.find((p) => p._id === String(projectId));
  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }
  if (project.createdBy !== String(user.userId)) {
    const err = new Error('You can only attach files to your own projects');
    err.statusCode = 403;
    throw err;
  }

  const attachment = {
    _id: crypto.randomUUID(),
    fileName: String(fileName).trim(),
    fileUrl: String(fileUrl).trim(),
    publicId: String(publicId).trim(),
    fileType: String(fileType).trim(),
    fileSize: Number(fileSize) || 0,
    uploadedBy: String(user.userId),
    uploadedByName: user.name,
    uploadedAt: new Date().toISOString()
  };
  project.attachments.push(attachment);
  project.updatedAt = new Date().toISOString();
  return normalizeId(project);
}

export async function deleteProjectAttachment(projectId, attachmentId, user) {
  if (isMongoMode()) {
    const project = await Project.findById(projectId);
    if (!project) {
      const err = new Error('Project not found');
      err.statusCode = 404;
      throw err;
    }
    if (String(project.createdBy) !== String(user.userId)) {
      const err = new Error('You can only delete files from your own projects');
      err.statusCode = 403;
      throw err;
    }

    const attachment = project.attachments.id(attachmentId);
    if (!attachment) {
      const err = new Error('Attachment not found');
      err.statusCode = 404;
      throw err;
    }

    attachment.deleteOne();
    await project.save();
    return normalizeId(project);
  }

  const project = memoryStore.projects.find((p) => p._id === String(projectId));
  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }
  if (project.createdBy !== String(user.userId)) {
    const err = new Error('You can only delete files from your own projects');
    err.statusCode = 403;
    throw err;
  }

  const idx = project.attachments.findIndex((a) => a._id === String(attachmentId));
  if (idx === -1) {
    const err = new Error('Attachment not found');
    err.statusCode = 404;
    throw err;
  }

  project.attachments.splice(idx, 1);
  project.updatedAt = new Date().toISOString();
  return normalizeId(project);
}

export async function listTasks({ user, developerId, projectId, status, priority, search } = {}) {
  const scopeFilter = buildScopeFilter(user, developerId);

  if (isMongoMode()) {
    const query = {};
    if (scopeFilter.createdBy) {
      if (!mongoose.Types.ObjectId.isValid(scopeFilter.createdBy)) {
        return [];
      }
      query.createdBy = scopeFilter.createdBy;
    }
    if (projectId && projectId !== 'all') {
      query.projectId = projectId;
    }
    if (status && status !== 'All') {
      query.status = status;
    }
    if (priority && priority !== 'All') {
      query.priority = priority;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { key: regex },
        { title: regex },
        { blockerNote: regex },
        { notes: regex },
        { projectName: regex },
        { projectCode: regex },
        { createdByName: regex }
      ];
    }

    const tasks = await Task.find(query).sort({ updatedAt: -1 }).lean();
    return tasks.map(normalizeId);
  }

  let filtered = [...memoryStore.tasks];

  if (scopeFilter.createdBy) {
    filtered = filtered.filter((t) => t.createdBy === String(scopeFilter.createdBy));
  }
  if (projectId && projectId !== 'all') {
    filtered = filtered.filter((t) => t.projectId === projectId);
  }
  if (status && status !== 'All') {
    filtered = filtered.filter((t) => t.status === status);
  }
  if (priority && priority !== 'All') {
    filtered = filtered.filter((t) => t.priority === priority);
  }
  if (search && search.trim()) {
    const term = search.trim().toLowerCase();
    filtered = filtered.filter(
      (t) =>
        t.key.toLowerCase().includes(term) ||
        t.title.toLowerCase().includes(term) ||
        (t.blockerNote || '').toLowerCase().includes(term) ||
        (t.notes || '').toLowerCase().includes(term) ||
        t.projectName.toLowerCase().includes(term) ||
        t.projectCode.toLowerCase().includes(term) ||
        (t.createdByName || '').toLowerCase().includes(term)
    );
  }

  filtered.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  return filtered;
}

function sanitizeLinksInput(links, useMongoId = true) {
  if (!Array.isArray(links)) return [];
  const cleaned = [];
  for (const item of links) {
    const rawUrl = String(item?.url || '').trim();
    if (!rawUrl) continue;
    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const rawLabel = String(item?.label || '').trim();
    cleaned.push({
      ...(useMongoId ? {} : { _id: crypto.randomUUID() }),
      label: rawLabel,
      url: normalizedUrl
    });
  }
  return cleaned;
}

function sanitizeAttachmentInput(att, user, useMongoId = true) {
  return {
    ...(useMongoId ? {} : { _id: crypto.randomUUID() }),
    fileName: String(att.fileName).trim(),
    fileUrl: String(att.fileUrl).trim(),
    publicId: String(att.publicId).trim(),
    fileType: String(att.fileType).trim(),
    fileSize: Number(att.fileSize) || 0,
    uploadedBy: useMongoId ? user.userId : String(user.userId),
    uploadedByName: user.name,
    uploadedAt: useMongoId ? new Date() : new Date().toISOString()
  };
}

export async function createTask(
  {
    title,
    projectId,
    projectName,
    status = 'To Do',
    priority = 'Medium',
    blockerNote = '',
    notes = '',
    links = [],
    dueDate = '',
    attachments = []
  },
  user
) {
  const cleanTitle = String(title || '').trim();
  const cleanProjectName = String(projectName || '').trim();

  if (!cleanTitle || (!projectId && !cleanProjectName)) {
    const err = new Error('Task title and project name are required');
    err.statusCode = 400;
    throw err;
  }

  if (isMongoMode()) {
    let project;
    if (cleanProjectName) {
      const resolved = await resolveOrCreateProjectByName(cleanProjectName, user);
      project = await Project.findByIdAndUpdate(
        resolved._id,
        { $inc: { taskCounter: 1 } },
        { new: true }
      );
    } else {
      project = await Project.findOneAndUpdate(
        { _id: projectId, createdBy: user.userId },
        { $inc: { taskCounter: 1 } },
        { new: true }
      );
    }

    if (!project) {
      const err = new Error('Project not found in your workspace');
      err.statusCode = 404;
      throw err;
    }

    const validAttachments = Array.isArray(attachments)
      ? attachments
          .filter((a) => a?.fileName && a?.fileUrl && a?.publicId && a?.fileType)
          .map((a) => sanitizeAttachmentInput(a, user, true))
      : [];
    const validLinks = sanitizeLinksInput(links, true);

    const created = await Task.create({
      key: `${project.code}-${project.taskCounter}`,
      title: cleanTitle,
      projectId: project._id,
      projectCode: project.code,
      projectName: project.name,
      createdBy: user.userId,
      createdByName: user.name,
      status: ['To Do', 'In Progress', 'Blocked', 'Done'].includes(status) ? status : 'To Do',
      priority: ['High', 'Medium', 'Low'].includes(priority) ? priority : 'Medium',
      blockerNote: String(blockerNote || '').trim(),
      notes: String(notes || '').trim(),
      links: validLinks,
      dueDate: String(dueDate || ''),
      attachments: validAttachments
    });

    return normalizeId(created);
  }

  let project;
  if (cleanProjectName) {
    project = await resolveOrCreateProjectByName(cleanProjectName, user);
  } else {
    project = memoryStore.projects.find(
      (p) => p._id === projectId && p.createdBy === String(user.userId)
    );
  }

  if (!project) {
    const err = new Error('Project not found in your workspace');
    err.statusCode = 404;
    throw err;
  }

  project.taskCounter += 1;
  project.updatedAt = new Date().toISOString();

  const validMemoryAttachments = Array.isArray(attachments)
    ? attachments
        .filter((a) => a?.fileName && a?.fileUrl && a?.publicId && a?.fileType)
        .map((a) => sanitizeAttachmentInput(a, user, false))
    : [];
  const validMemoryLinks = sanitizeLinksInput(links, false);

  const now = new Date().toISOString();
  const task = {
    _id: crypto.randomUUID(),
    key: `${project.code}-${project.taskCounter}`,
    title: cleanTitle,
    projectId: project._id,
    projectCode: project.code,
    projectName: project.name,
    createdBy: String(user.userId),
    createdByName: user.name,
    status: ['To Do', 'In Progress', 'Blocked', 'Done'].includes(status) ? status : 'To Do',
    priority: ['High', 'Medium', 'Low'].includes(priority) ? priority : 'Medium',
    blockerNote: String(blockerNote || '').trim(),
    notes: String(notes || '').trim(),
    links: validMemoryLinks,
    dueDate: String(dueDate || ''),
    attachments: validMemoryAttachments,
    createdAt: now,
    updatedAt: now
  };

  memoryStore.tasks.unshift(task);
  return task;
}

export async function updateTask(id, updates, user) {
  const allowedUpdates = {};
  if (updates.title !== undefined) {
    if (!String(updates.title).trim()) {
      const err = new Error('Task title cannot be empty');
      err.statusCode = 400;
      throw err;
    }
    allowedUpdates.title = String(updates.title).trim();
  }
  if (updates.status !== undefined) {
    if (!['To Do', 'In Progress', 'Blocked', 'Done'].includes(updates.status)) {
      const err = new Error('Invalid task status');
      err.statusCode = 400;
      throw err;
    }
    allowedUpdates.status = updates.status;
  }
  if (updates.priority !== undefined) {
    if (!['High', 'Medium', 'Low'].includes(updates.priority)) {
      const err = new Error('Invalid task priority');
      err.statusCode = 400;
      throw err;
    }
    allowedUpdates.priority = updates.priority;
  }
  if (updates.blockerNote !== undefined) {
    allowedUpdates.blockerNote = String(updates.blockerNote).trim();
  }
  if (updates.notes !== undefined) {
    allowedUpdates.notes = String(updates.notes).trim();
  }
  if (updates.links !== undefined) {
    allowedUpdates.links = sanitizeLinksInput(updates.links, isMongoMode());
  }
  if (updates.dueDate !== undefined) {
    allowedUpdates.dueDate = String(updates.dueDate);
  }

  if (isMongoMode()) {
    const existingTask = await Task.findById(id);
    if (!existingTask) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      throw err;
    }
    if (String(existingTask.createdBy) !== String(user.userId)) {
      const err = new Error('You can only edit your own tasks');
      err.statusCode = 403;
      throw err;
    }

    if (updates.projectName !== undefined) {
      const trimmedProj = String(updates.projectName).trim();
      if (!trimmedProj) {
        const err = new Error('Project name cannot be empty');
        err.statusCode = 400;
        throw err;
      }
      if (trimmedProj.toLowerCase() !== existingTask.projectName.toLowerCase()) {
        const resolved = await resolveOrCreateProjectByName(trimmedProj, user);
        const targetProject = await Project.findByIdAndUpdate(
          resolved._id,
          { $inc: { taskCounter: 1 } },
          { new: true }
        );
        allowedUpdates.projectId = targetProject._id;
        allowedUpdates.projectCode = targetProject.code;
        allowedUpdates.projectName = targetProject.name;
        allowedUpdates.key = `${targetProject.code}-${targetProject.taskCounter}`;
      }
    }

    const updated = await Task.findByIdAndUpdate(
      id,
      { $set: allowedUpdates },
      { new: true, runValidators: true }
    );
    return normalizeId(updated);
  }

  const index = memoryStore.tasks.findIndex((t) => t._id === id);
  if (index === -1) {
    const err = new Error('Task not found');
    err.statusCode = 404;
    throw err;
  }

  const currentTask = memoryStore.tasks[index];
  if (currentTask.createdBy !== String(user.userId)) {
    const err = new Error('You can only edit your own tasks');
    err.statusCode = 403;
    throw err;
  }

  if (updates.projectName !== undefined) {
    const trimmedProj = String(updates.projectName).trim();
    if (!trimmedProj) {
      const err = new Error('Project name cannot be empty');
      err.statusCode = 400;
      throw err;
    }
    if (trimmedProj.toLowerCase() !== currentTask.projectName.toLowerCase()) {
      const targetProject = await resolveOrCreateProjectByName(trimmedProj, user);
      targetProject.taskCounter += 1;
      targetProject.updatedAt = new Date().toISOString();
      allowedUpdates.projectId = targetProject._id;
      allowedUpdates.projectCode = targetProject.code;
      allowedUpdates.projectName = targetProject.name;
      allowedUpdates.key = `${targetProject.code}-${targetProject.taskCounter}`;
    }
  }

  const updated = {
    ...currentTask,
    ...allowedUpdates,
    updatedAt: new Date().toISOString()
  };
  memoryStore.tasks[index] = updated;
  return updated;
}

export async function deleteTask(id, user) {
  if (isMongoMode()) {
    const existing = await Task.findById(id);
    if (!existing) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      throw err;
    }
    if (String(existing.createdBy) !== String(user.userId)) {
      const err = new Error('You can only delete your own tasks');
      err.statusCode = 403;
      throw err;
    }
    await Task.findByIdAndDelete(id);
    return { deleted: true, id: String(existing._id) };
  }

  const index = memoryStore.tasks.findIndex((t) => t._id === id);
  if (index === -1) {
    const err = new Error('Task not found');
    err.statusCode = 404;
    throw err;
  }
  if (memoryStore.tasks[index].createdBy !== String(user.userId)) {
    const err = new Error('You can only delete your own tasks');
    err.statusCode = 403;
    throw err;
  }

  memoryStore.tasks.splice(index, 1);
  return { deleted: true, id };
}

export async function addTaskAttachment(taskId, user, attachmentData) {
  const { fileName, fileUrl, publicId, fileType, fileSize } = attachmentData || {};
  if (!fileName || !fileUrl || !publicId || !fileType) {
    const err = new Error('fileName, fileUrl, publicId, and fileType are required');
    err.statusCode = 400;
    throw err;
  }

  if (isMongoMode()) {
    const task = await Task.findById(taskId);
    if (!task) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      throw err;
    }
    if (String(task.createdBy) !== String(user.userId)) {
      const err = new Error('You can only attach files to your own tasks');
      err.statusCode = 403;
      throw err;
    }

    task.attachments.push(sanitizeAttachmentInput({ fileName, fileUrl, publicId, fileType, fileSize }, user, true));
    await task.save();
    return normalizeId(task);
  }

  const task = memoryStore.tasks.find((t) => t._id === String(taskId));
  if (!task) {
    const err = new Error('Task not found');
    err.statusCode = 404;
    throw err;
  }
  if (task.createdBy !== String(user.userId)) {
    const err = new Error('You can only attach files to your own tasks');
    err.statusCode = 403;
    throw err;
  }

  if (!Array.isArray(task.attachments)) {
    task.attachments = [];
  }
  task.attachments.push(sanitizeAttachmentInput({ fileName, fileUrl, publicId, fileType, fileSize }, user, false));
  task.updatedAt = new Date().toISOString();
  return normalizeId(task);
}

export async function deleteTaskAttachment(taskId, attachmentId, user) {
  if (isMongoMode()) {
    const task = await Task.findById(taskId);
    if (!task) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      throw err;
    }
    if (String(task.createdBy) !== String(user.userId)) {
      const err = new Error('You can only delete files from your own tasks');
      err.statusCode = 403;
      throw err;
    }

    const attachment = task.attachments.id(attachmentId);
    if (!attachment) {
      const err = new Error('Attachment not found');
      err.statusCode = 404;
      throw err;
    }

    attachment.deleteOne();
    await task.save();
    return normalizeId(task);
  }

  const task = memoryStore.tasks.find((t) => t._id === String(taskId));
  if (!task) {
    const err = new Error('Task not found');
    err.statusCode = 404;
    throw err;
  }
  if (task.createdBy !== String(user.userId)) {
    const err = new Error('You can only delete files from your own tasks');
    err.statusCode = 403;
    throw err;
  }

  const idx = (task.attachments || []).findIndex((a) => a._id === String(attachmentId));
  if (idx === -1) {
    const err = new Error('Attachment not found');
    err.statusCode = 404;
    throw err;
  }

  task.attachments.splice(idx, 1);
  task.updatedAt = new Date().toISOString();
  return normalizeId(task);
}

export async function getDashboardSummary({ user, developerId, projectId }) {
  const scopeFilter = buildScopeFilter(user, developerId);

  if (isMongoMode()) {
    const query = {};
    if (scopeFilter.createdBy) {
      if (!mongoose.Types.ObjectId.isValid(scopeFilter.createdBy)) {
        return buildSummary([]);
      }
      query.createdBy = scopeFilter.createdBy;
    }
    if (projectId && projectId !== 'all') {
      query.projectId = projectId;
    }
    const tasks = await Task.find(query).lean();
    return buildSummary(tasks);
  }

  let tasks = [...memoryStore.tasks];
  if (scopeFilter.createdBy) {
    tasks = tasks.filter((t) => t.createdBy === String(scopeFilter.createdBy));
  }
  if (projectId && projectId !== 'all') {
    tasks = tasks.filter((t) => t.projectId === projectId);
  }

  return buildSummary(tasks);
}
