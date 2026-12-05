// Modul Pengaman Operasional ARENA57 (Selaras dengan skema RTDB ARENA57)
const ArenaGuard = (() => {
  const lockedKeys = new Set();

  function watchConnection(onChange) {
    const statusRef = (typeof ArenaFirebase !== "undefined" && typeof ArenaFirebase.getStatusRef === "function")
      ? ArenaFirebase.getStatusRef()
      : (typeof db !== "undefined" && db ? db.ref(".info/connected") : null);

    if (!statusRef || typeof onChange !== "function") return () => {};

    const handler = (snap) => {
      onChange(Boolean(snap.val()));
    };

    statusRef.on("value", handler);
    return () => statusRef.off("value", handler);
  }

  async function runOnce(lockKey, taskFn) {
    if (lockedKeys.has(lockKey)) {
      return { ok: false, reason: "Pembaruan sedang diproses, mohon tunggu sebentar." };
    }
    lockedKeys.add(lockKey);
    try {
      const result = await taskFn();
      return { ok: true, data: result };
    } catch (error) {
      console.error("[ARENA57 Guard Error]:", error);
      return { ok: false, reason: error.message || "Gagal menyimpan perubahan." };
    } finally {
      lockedKeys.delete(lockKey);
    }
  }

  function validateScoreUpdate(matchData, nextScoreA, nextScoreB, allowFinishedEdit = false) {
    if (!matchData) {
      return { valid: false, message: "Data pertandingan tidak ditemukan." };
    }
    if (matchData.status === "finished" && !allowFinishedEdit) {
      return {
        valid: false,
        message: "Pertandingan berstatus SELESAI (terkunci). Buka kembali laga terlebih dahulu bila ingin mengoreksi."
      };
    }
    if (
      typeof nextScoreA !== "number" ||
      typeof nextScoreB !== "number" ||
      Number.isNaN(nextScoreA) ||
      Number.isNaN(nextScoreB) ||
      nextScoreA < 0 ||
      nextScoreB < 0
    ) {
      return { valid: false, message: "Skor tidak boleh negatif atau tidak valid." };
    }
    return { valid: true };
  }

  async function updateMatchScore({
    matchId,
    scoreA,
    scoreB,
    status = "live",
    actor = "Panitia / Wasit",
    allowFinishedEdit = false
  }) {
    if (typeof db === "undefined" || !db) {
      throw new Error("Database Firebase belum terinisialisasi.");
    }
    if (!matchId) {
      throw new Error("ID pertandingan wajib diisi.");
    }

    return runOnce(`score:${matchId}`, async () => {
      const matchRef = db.ref(`matches/${matchId}`);
      const snap = await matchRef.once("value");
      const current = snap.val();

      const check = validateScoreUpdate(current, scoreA, scoreB, allowFinishedEdit);
      if (!check.valid) {
        throw new Error(check.message);
      }

      const now = Date.now();
      const prevA = Number(current.skorA ?? 0);
      const prevB = Number(current.skorB ?? 0);

      await matchRef.update({
        skorA: scoreA,
        skorB: scoreB,
        status,
        terakhirDiubahOleh: actor,
        diupdatePada: now
      });

      const logRef = db.ref(`auditLogs/${matchId}`).push();
      await logRef.set({
        matchId,
        actor,
        action: "UPDATE_SCORE",
        before: { skorA: prevA, skorB: prevB, status: current.status || "upcoming" },
        after: { skorA: scoreA, skorB: scoreB, status },
        createdAt: now
      });

      return { matchId, skorA: scoreA, skorB: scoreB, status };
    });
  }

  return {
    watchConnection,
    runOnce,
    validateScoreUpdate,
    updateMatchScore
  };
})();
