import { type User, type InsertUser, type Task, type AppSettings } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByWhatsapp(whatsappNumber: string): Promise<User | undefined>;
  createUser(user: Omit<User, "id" | "createdAt">): Promise<User>;
  updateUserStatus(id: string, status: string): Promise<void>;
  updateUserRole(id: string, role: string): Promise<void>;
  deleteUser(id: string): Promise<void>;
  getAllUsers(): Promise<User[]>;
  getPendingUsers(): Promise<User[]>;
  markUserAsSubmitted(id: string): Promise<void>;
  resetAllSubmissionStatus(): Promise<void>;
  resetMemberSubmissionStatus(): Promise<void>;

  getTask(id: string): Promise<Task | undefined>;
  createTask(task: Omit<Task, "id" | "createdAt">): Promise<Task>;
  deleteTask(id: string): Promise<void>;
  getAllTasks(): Promise<Task[]>;
  getTasksByUserId(userId: string): Promise<Task[]>;
  clearAllMemberTasks(): Promise<void>;
  clearAllTasks(): Promise<void>;

  getSettings(): Promise<AppSettings>;
  updateSettings(noteFeatureEnabled: boolean, taskSubmissionEnabled: boolean): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private tasks: Map<string, Task>;
  private settings: AppSettings;

  constructor() {
    this.users = new Map();
    this.tasks = new Map();
    
    this.settings = {
      id: randomUUID(),
      noteFeatureEnabled: true,
      taskSubmissionEnabled: true,
    };

    const adminId = randomUUID();
    const adminUser: User = {
      id: adminId,
      fullName: "Huzaifa Abbasi",
      whatsappNumber: "+923001234567",
      email: "huzaifaabbasi057@gmail.com",
      password: "$2b$10$x34n2w4TfretRWejqUm9h.dS6ZGgiEBp1bBxlAHqjLvJG7mECCkIO",
      role: "admin",
      isOwner: true,
      status: "approved",
      hasSubmittedTask: false,
      createdAt: new Date(),
    };
    this.users.set(adminId, adminUser);
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((user) => user.email === email);
  }

  async getUserByWhatsapp(whatsappNumber: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.whatsappNumber === whatsappNumber
    );
  }

  async createUser(userData: Omit<User, "id" | "createdAt">): Promise<User> {
    const id = randomUUID();
    const user: User = {
      ...userData,
      id,
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async updateUserStatus(id: string, status: string): Promise<void> {
    const user = this.users.get(id);
    if (user) {
      user.status = status;
      this.users.set(id, user);
    }
  }

  async updateUserRole(id: string, role: string): Promise<void> {
    const user = this.users.get(id);
    if (user) {
      user.role = role;
      this.users.set(id, user);
    }
  }

  async deleteUser(id: string): Promise<void> {
    this.users.delete(id);
    const userTasks = Array.from(this.tasks.values()).filter(
      (task) => task.userId === id
    );
    userTasks.forEach((task) => this.tasks.delete(task.id));
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async getPendingUsers(): Promise<User[]> {
    return Array.from(this.users.values())
      .filter((user) => user.status === "pending")
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getTask(id: string): Promise<Task | undefined> {
    return this.tasks.get(id);
  }

  async createTask(taskData: Omit<Task, "id" | "createdAt">): Promise<Task> {
    const id = randomUUID();
    const task: Task = {
      ...taskData,
      id,
      createdAt: new Date(),
      pdfSections: taskData.pdfSections || [],
    };
    this.tasks.set(id, task);
    return task;
  }

  async deleteTask(id: string): Promise<void> {
    this.tasks.delete(id);
  }

  async getAllTasks(): Promise<Task[]> {
    return Array.from(this.tasks.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async getTasksByUserId(userId: string): Promise<Task[]> {
    return Array.from(this.tasks.values())
      .filter((task) => task.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getSettings(): Promise<AppSettings> {
    return this.settings;
  }

  async updateSettings(noteFeatureEnabled: boolean, taskSubmissionEnabled: boolean): Promise<void> {
    this.settings.noteFeatureEnabled = noteFeatureEnabled;
    this.settings.taskSubmissionEnabled = taskSubmissionEnabled;
  }

  async markUserAsSubmitted(id: string): Promise<void> {
    const user = this.users.get(id);
    if (user) {
      user.hasSubmittedTask = true;
      this.users.set(id, user);
    }
  }

  async resetAllSubmissionStatus(): Promise<void> {
    Array.from(this.users.values()).forEach((user) => {
      user.hasSubmittedTask = false;
      this.users.set(user.id, user);
    });
  }

  async resetMemberSubmissionStatus(): Promise<void> {
    Array.from(this.users.values()).forEach((user) => {
      if (user.role === "member") {
        user.hasSubmittedTask = false;
        this.users.set(user.id, user);
      }
    });
  }

  async clearAllMemberTasks(): Promise<void> {
    const memberTasks = Array.from(this.tasks.values()).filter((task) => {
      const user = Array.from(this.users.values()).find((u) => u.id === task.userId);
      return user && user.role === "member";
    });
    memberTasks.forEach((task) => this.tasks.delete(task.id));
  }

  async clearAllTasks(): Promise<void> {
    this.tasks.clear();
  }
}

export const storage = new MemStorage();
