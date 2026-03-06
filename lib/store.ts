import fs from "fs";
import path from "path";

const DATA_FILE = path.join(process.cwd(), "data", "projects.json");

export interface Project {
  projectId: string;
  name: string;
  url: string;
  payoutEmail: string;
  userId: string;
  createdAt: string;
}

function ensureFile() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, "[]", "utf-8");
}

export function getProjects(): Project[] {
  ensureFile();
  const raw = fs.readFileSync(DATA_FILE, "utf-8");
  return JSON.parse(raw) as Project[];
}

export function getProjectsByUser(userId: string): Project[] {
  return getProjects().filter((p) => p.userId === userId);
}

export function addProject(project: Project): void {
  const projects = getProjects();
  projects.push(project);
  fs.writeFileSync(DATA_FILE, JSON.stringify(projects, null, 2), "utf-8");
}
