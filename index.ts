import { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "./pages/api/auth/[...nextauth]";
import { PrismaClient } from "@prisma/client";
import formidable from "formidable";
import path from "path";
import fs from "fs";

export const config = { api: { bodyParser: false } };

const prisma = new PrismaClient();

// Fixed conversion rate: 1 USD = 83.5 INR
const toINR = (amount: number, currency: string) => {
  const rates: Record<string, number> = { USD: 83.5, EUR: 90.2, GBP: 105.0, INR: 1 };
  return amount * (rates[currency] || 83.5);
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions);
  if (!session) return res.status(401).json({ error: "Unauthorized" });
  const user = session.user as any;

  if (req.method === "GET") {
    let where: any = {};
    if (user.role === "EMPLOYEE") {
      const dbUser = await prisma.user.findUnique({ where: { email: user.email! } });
      where.userId = dbUser?.id;
    } else if (user.role === "MANAGER") {
      where.status = "pending_manager";
    } else if (user.role === "ADMIN") {
      where.status = { in: ["pending_admin", "approved", "rejected"] };
    }
    const expenses = await prisma.expense.findMany({ where, include: { user: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" } });
    return res.json(expenses);
  }

  if (req.method === "POST") {
    if (user.role !== "EMPLOYEE") return res.status(403).json({ error: "Forbidden" });
    const uploadDir = path.join(process.cwd(), "public/uploads");
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

    const form = formidable({ uploadDir, keepExtensions: true, maxFileSize: 5 * 1024 * 1024 });
    form.parse(req, async (err, fields, files) => {
      if (err) return res.status(400).json({ error: "Form parse error" });

      const amount = parseFloat(String(fields.amount?.[0] || fields.amount || 0));
      const currency = String(fields.currency?.[0] || fields.currency || "USD");
      const category = String(fields.category?.[0] || fields.category || "");
      const description = String(fields.description?.[0] || fields.description || "");

      let receiptPath: string | null = null;
      let ocrText: string | null = null;
      const file = Array.isArray(files.receipt) ? files.receipt[0] : files.receipt;
      if (file) {
        receiptPath = "/uploads/" + path.basename(file.filepath);
        // Mock OCR - in real usage: await Tesseract.recognize(file.filepath)
        ocrText = `[OCR Mock] Detected amount: $${amount} | Vendor: DEMO CORP | Date: ${new Date().toLocaleDateString()}`;
      }

      const dbUser = await prisma.user.findUnique({ where: { email: user.email! } });
      if (!dbUser) return res.status(400).json({ error: "User not found" });

      const expense = await prisma.expense.create({
        data: {
          userId: dbUser.id,
          amount,
          currency,
          amountInr: toINR(amount, currency),
          category,
          description,
          receiptPath,
          ocrText,
          status: "pending_manager",
        },
      });
      return res.json(expense);
    });
    return;
  }

  res.status(405).end();
}
