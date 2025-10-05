import type { Express } from "express";
import { createServer, type Server } from "http";
import express from "express";
import bcrypt from "bcrypt";
import multer from "multer";
import path from "path";
import fs from "fs";
import { storage } from "./storage";
import { authenticateToken, requireAdmin, generateToken, type AuthRequest } from "./middleware/auth";
import { insertUserSchema, loginSchema, insertTaskSchema } from "@shared/schema";

const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const multerStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + "-" + file.originalname);
  },
});

const upload = multer({
  storage: multerStorage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed"));
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/auth/register", async (req, res) => {
    try {
      const validatedData = insertUserSchema.parse(req.body);

      const existingUserByEmail = await storage.getUserByEmail(validatedData.email);
      if (existingUserByEmail) {
        return res.status(400).json({ message: "Email already registered" });
      }

      const existingUserByWhatsapp = await storage.getUserByWhatsapp(validatedData.whatsappNumber);
      if (existingUserByWhatsapp) {
        return res.status(400).json({ message: "WhatsApp number already registered" });
      }

      const hashedPassword = await bcrypt.hash(validatedData.password, 10);

      const user = await storage.createUser({
        fullName: validatedData.fullName,
        whatsappNumber: validatedData.whatsappNumber,
        email: validatedData.email,
        password: hashedPassword,
        role: "member",
        isOwner: false,
        status: "pending",
        hasSubmittedTask: false,
      });

      res.status(201).json({ message: "Registration successful", userId: user.id });
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const validatedData = loginSchema.parse(req.body);

      const user = await storage.getUserByEmail(validatedData.email);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      if (user.status !== "approved") {
        return res.status(403).json({ message: "Account not approved yet" });
      }

      const isPasswordValid = await bcrypt.compare(validatedData.password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const token = generateToken({ id: user.id, email: user.email, role: user.role });

      const userWithoutPassword = {
        id: user.id,
        fullName: user.fullName,
        whatsappNumber: user.whatsappNumber,
        email: user.email,
        role: user.role,
        isOwner: user.isOwner,
        status: user.status,
        hasSubmittedTask: user.hasSubmittedTask,
        createdAt: user.createdAt,
      };

      res.json({ token, user: userWithoutPassword });
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Login failed" });
    }
  });

  app.get("/api/auth/me", authenticateToken, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const user = await storage.getUser(req.user.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const userWithoutPassword = {
        id: user.id,
        fullName: user.fullName,
        whatsappNumber: user.whatsappNumber,
        email: user.email,
        role: user.role,
        isOwner: user.isOwner,
        status: user.status,
        hasSubmittedTask: user.hasSubmittedTask,
        createdAt: user.createdAt,
      };

      res.json(userWithoutPassword);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch user data" });
    }
  });

  app.get("/api/users", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const usersWithoutPassword = users.map((user) => ({
        id: user.id,
        fullName: user.fullName,
        whatsappNumber: user.whatsappNumber,
        email: user.email,
        role: user.role,
        isOwner: user.isOwner,
        status: user.status,
        hasSubmittedTask: user.hasSubmittedTask,
        createdAt: user.createdAt,
      }));
      res.json(usersWithoutPassword);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.get("/api/users/pending", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const users = await storage.getPendingUsers();
      const usersWithoutPassword = users.map((user) => ({
        id: user.id,
        fullName: user.fullName,
        whatsappNumber: user.whatsappNumber,
        email: user.email,
        role: user.role,
        isOwner: user.isOwner,
        status: user.status,
        hasSubmittedTask: user.hasSubmittedTask,
        createdAt: user.createdAt,
      }));
      res.json(usersWithoutPassword);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch pending users" });
    }
  });

  app.post("/api/users/:id/approve", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.updateUserStatus(id, "approved");
      res.json({ message: "User approved successfully" });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to approve user" });
    }
  });

  app.post("/api/users/:id/reject", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.updateUserStatus(id, "rejected");
      res.json({ message: "User rejected successfully" });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to reject user" });
    }
  });

  app.put("/api/users/:id/role", authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const { role } = req.body;
      
      if (role !== "admin" && role !== "member") {
        return res.status(400).json({ message: "Invalid role" });
      }
      
      const currentUser = await storage.getUser(req.user!.id);
      if (!currentUser?.isOwner) {
        return res.status(403).json({ message: "Only the owner can change user roles" });
      }
      
      const targetUser = await storage.getUser(id);
      if (!targetUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      if (targetUser.isOwner) {
        return res.status(403).json({ message: "Cannot change owner role" });
      }
      
      await storage.updateUserRole(id, role);
      res.json({ message: "User role updated successfully" });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to update user role" });
    }
  });

  app.delete("/api/users/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteUser(id);
      res.json({ message: "User deleted successfully" });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  app.get("/api/tasks", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const tasks = await storage.getAllTasks();
      res.json(tasks);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  app.get("/api/tasks/my-tasks", authenticateToken, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      const tasks = await storage.getTasksByUserId(req.user.id);
      res.json(tasks);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  app.post("/api/tasks", authenticateToken, upload.any(), async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const currentUser = await storage.getUser(req.user.id);
      if (!currentUser) {
        return res.status(401).json({ message: "User not found" });
      }

      if (currentUser.hasSubmittedTask) {
        return res.status(403).json({ message: "You have already submitted a task. Please wait for the owner to reset submissions." });
      }

      const settings = await storage.getSettings();
      
      if (!settings.taskSubmissionEnabled) {
        return res.status(403).json({ message: "Task submission is currently disabled" });
      }
      
      if (!settings.noteFeatureEnabled && req.body.note) {
        return res.status(400).json({ message: "Note feature is currently disabled" });
      }

      const pdfSectionsData = req.body.pdfSections ? JSON.parse(req.body.pdfSections) : [];
      
      const validatedData = insertTaskSchema.parse({
        fullName: req.body.fullName,
        whatsappNumber: req.body.whatsappNumber,
        gmail: req.body.gmail,
        note: req.body.note || "",
        pdfSections: pdfSectionsData,
      });

      const files = (req.files as Express.Multer.File[]) || [];
      const pdfSections = pdfSectionsData.map((section: any, index: number) => {
        const sectionFiles = files
          .filter((file) => file.fieldname === `section_${index}`)
          .map((file) => file.filename);
        
        return {
          heading: section.heading,
          files: sectionFiles,
        };
      });

      const task = await storage.createTask({
        userId: req.user.id,
        fullName: validatedData.fullName,
        whatsappNumber: validatedData.whatsappNumber,
        gmail: validatedData.gmail,
        note: settings.noteFeatureEnabled ? (validatedData.note || null) : null,
        pdfSections: pdfSections,
      });

      await storage.markUserAsSubmitted(req.user.id);

      res.status(201).json(task);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Failed to create task" });
    }
  });

  app.delete("/api/tasks/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const task = await storage.getTask(id);
      
      if (task && task.pdfSections) {
        task.pdfSections.forEach((section) => {
          section.files.forEach((filename) => {
            const filePath = path.join(uploadsDir, filename);
            if (fs.existsSync(filePath)) {
              fs.unlinkSync(filePath);
            }
          });
        });
      }

      await storage.deleteTask(id);
      res.json({ message: "Task deleted successfully" });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete task" });
    }
  });

  app.get("/api/settings", authenticateToken, async (req, res) => {
    try {
      const settings = await storage.getSettings();
      res.json(settings);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch settings" });
    }
  });

  app.put("/api/settings", authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const currentUser = await storage.getUser(req.user!.id);
      if (!currentUser?.isOwner) {
        return res.status(403).json({ message: "Only the owner can update settings" });
      }

      const currentSettings = await storage.getSettings();
      const { noteFeatureEnabled, taskSubmissionEnabled } = req.body;
      
      const wasSubmissionEnabled = currentSettings.taskSubmissionEnabled;
      const newSubmissionEnabled = taskSubmissionEnabled !== undefined ? taskSubmissionEnabled : currentSettings.taskSubmissionEnabled;
      
      if (wasSubmissionEnabled && !newSubmissionEnabled) {
        await storage.resetAllSubmissionStatus();
      }
      
      await storage.updateSettings(
        noteFeatureEnabled !== undefined ? noteFeatureEnabled : currentSettings.noteFeatureEnabled,
        newSubmissionEnabled
      );
      res.json({ message: "Settings updated successfully" });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to update settings" });
    }
  });

  app.post("/api/tasks/clear-member-tasks", authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const currentUser = await storage.getUser(req.user!.id);
      if (!currentUser?.isOwner) {
        return res.status(403).json({ message: "Only the owner can clear member tasks" });
      }

      await storage.clearAllMemberTasks();
      await storage.resetMemberSubmissionStatus();
      
      res.json({ message: "All member tasks cleared successfully" });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to clear member tasks" });
    }
  });

  app.post("/api/tasks/clear-all-tasks", authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const currentUser = await storage.getUser(req.user!.id);
      if (!currentUser?.isOwner) {
        return res.status(403).json({ message: "Only the owner can clear all tasks" });
      }

      await storage.clearAllTasks();
      await storage.resetAllSubmissionStatus();
      
      res.json({ message: "All tasks cleared successfully" });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to clear all tasks" });
    }
  });

  app.get("/api/files/:filename", authenticateToken, async (req, res) => {
    try {
      const { filename } = req.params;
      const filePath = path.join(uploadsDir, filename);
      
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: "File not found" });
      }
      
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
      res.setHeader("Accept-Ranges", "bytes");
      res.setHeader("Cache-Control", "private, max-age=3600");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.sendFile(filePath);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to retrieve file" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
