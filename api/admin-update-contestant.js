import { db } from "./firebase/admin.js";
import { requireAdmin } from "./_admin.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!requireAdmin(req, res)) return;

  const { contestantId, updates } = req.body || {};
  if (!contestantId || !updates || typeof updates !== "object") {
    return res.status(400).json({ error: "Missing contestantId or updates" });
  }

  const allowedUpdates = {};
  if (typeof updates.status === "string" && ["pending", "approved", "rejected"].includes(updates.status)) {
    allowedUpdates.status = updates.status;
  }
  if (typeof updates.voting_enabled === "boolean") {
    allowedUpdates.voting_enabled = updates.voting_enabled;
  }

  if (!Object.keys(allowedUpdates).length) {
    return res.status(400).json({ error: "No valid contestant updates supplied" });
  }

  try {
    if (!db) throw new Error("Firebase Admin is not configured");

    const contestantRef = db.ref(`contestants/${contestantId}`);
    const snapshot = await contestantRef.get();
    if (!snapshot.exists()) {
      return res.status(404).json({ error: "Contestant not found" });
    }

    await contestantRef.update(allowedUpdates);
    return res.status(200).json({ success: true, contestantId, updates: allowedUpdates });
  } catch (error) {
    console.error("Admin contestant update failed:", error);
    return res.status(500).json({ error: "Failed to update contestant" });
  }
}
