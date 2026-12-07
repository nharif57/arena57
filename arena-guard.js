/**
 * ARENA57 — ArenaGuard (Validasi & Sinkronisasi Skor Aman)
 * Mendukung skor live 1v1, Best-of-3 / games, dan multi-regu
 */

(function (global) {
  "use strict";

  const MAX_REASONABLE_SCORE = 9999;

  function clampScore(val, maxScore = MAX_REASONABLE_SCORE) {
    const num = Number(val);
    if (!Number.isFinite(num)) return 0;
    return Math.max(0, Math.min(maxScore, Math.trunc(num)));
  }

  function ensureGamesArray(matchData, jumlahGame = 3) {
    const total = Math.max(1, Math.min(7, Number(jumlahGame || matchData?.jumlahGame || 3)));
    const existing = Array.isArray(matchData?.games) ? matchData.games : [];
    const result = [];
    for (let i = 0; i < total; i++) {
      const g = existing[i] || {};
      result.push({
        game: i + 1,
        skorA: clampScore(g.skorA ?? 0),
        skorB: clampScore(g.skorB ?? 0),
        winner: g.winner === "A" || g.winner === "B" ? g.winner : null,
        finished: Boolean(g.finished)
      });
    }
    return result;
  }

  function countGameWins(games) {
    if (!Array.isArray(games)) return { winsA: 0, winsB: 0 };
    let winsA = 0;
    let winsB = 0;
    for (const g of games) {
      if (g.winner === "A") winsA++;
      else if (g.winner === "B") winsB++;
    }
    return { winsA, winsB };
  }

  function getActiveGameIndex(games) {
    if (!Array.isArray(games) || games.length === 0) return 0;
    const idx = games.findIndex((g) => !g.finished && !g.winner);
    return idx >= 0 ? idx : games.length - 1;
  }

  /**
   * Memperbarui skor 1v1 atau skor per game secara aman.
   * @param {Object} matchData - Objek data pertandingan saat ini
   * @param {Object} patch - { skorA, skorB, deltaA, deltaB, gameIndex, games, allowFinishedEdit, maxScore }
   */
  function updateMatchScore(matchData, patch = {}) {
    if (!matchData || typeof matchData !== "object") {
      return { ok: false, reason: "INVALID_MATCH", data: null };
    }

    const allowFinishedEdit = Boolean(patch.allowFinishedEdit);
    if (matchData.status === "finished" && !allowFinishedEdit) {
      return {
        ok: false,
        reason: "MATCH_FINISHED_LOCKED",
        data: matchData
      };
    }

    const maxScore = Number.isFinite(Number(patch.maxScore))
      ? Number(patch.maxScore)
      : MAX_REASONABLE_SCORE;

    const next = { ...matchData };

    // Jika memperbarui struktur multi-game / Best-of-3
    if (Array.isArray(patch.games) || typeof patch.gameIndex === "number" || matchData.mode === "best-of-3") {
      const games = ensureGamesArray(
        Array.isArray(patch.games) ? { ...next, games: patch.games } : next,
        patch.jumlahGame || next.jumlahGame || 3
      );

      if (typeof patch.gameIndex === "number" && games[patch.gameIndex]) {
        const g = { ...games[patch.gameIndex] };
        if (typeof patch.deltaA === "number") {
          g.skorA = clampScore((g.skorA || 0) + patch.deltaA, maxScore);
        } else if (patch.skorA !== undefined) {
          g.skorA = clampScore(patch.skorA, maxScore);
        }

        if (typeof patch.deltaB === "number") {
          g.skorB = clampScore((g.skorB || 0) + patch.deltaB, maxScore);
        } else if (patch.skorB !== undefined) {
          g.skorB = clampScore(patch.skorB, maxScore);
        }

        if (patch.gameWinner === "A" || patch.gameWinner === "B" || patch.gameWinner === null) {
          g.winner = patch.gameWinner;
          g.finished = patch.gameWinner !== null;
        }

        games[patch.gameIndex] = g;
      }

      const activeIdx = typeof patch.activeGameIndex === "number"
        ? Math.max(0, Math.min(games.length - 1, patch.activeGameIndex))
        : getActiveGameIndex(games);

      const { winsA, winsB } = countGameWins(games);
      const activeGame = games[activeIdx] || { skorA: 0, skorB: 0 };

      next.games = games;
      next.activeGameIndex = activeIdx;
      next.gameWinsA = winsA;
      next.gameWinsB = winsB;
      // Skor utama/live mencerminkan poin pada game aktif agar mudah dibaca saat reli berjalan
      next.skorA = clampScore(patch.skorA !== undefined ? patch.skorA : activeGame.skorA, maxScore);
      next.skorB = clampScore(patch.skorB !== undefined ? patch.skorB : activeGame.skorB, maxScore);
    } else {
      // Mode skor tunggal (points-race, timer-team, quiz, judge)
      if (typeof patch.deltaA === "number") {
        next.skorA = clampScore((next.skorA || 0) + patch.deltaA, maxScore);
      } else if (patch.skorA !== undefined) {
        next.skorA = clampScore(patch.skorA, maxScore);
      }

      if (typeof patch.deltaB === "number") {
        next.skorB = clampScore((next.skorB || 0) + patch.deltaB, maxScore);
      } else if (patch.skorB !== undefined) {
        next.skorB = clampScore(patch.skorB, maxScore);
      }
    }

    // Mode multi-regu
    if (Array.isArray(patch.regu)) {
      next.regu = patch.regu.map((r, idx) => ({
        ...r,
        id: r.id || `regu-${idx + 1}`,
        nama: String(r.nama || `Regu ${idx + 1}`),
        skor: clampScore(r.skor ?? 0, maxScore)
      }));
    }

    next.updatedAt = Date.now();
    return { ok: true, reason: "UPDATED", data: next };
  }

  function resolveMatchWinner(matchData) {
    if (!matchData) return null;
    if (matchData.mode === "best-of-3" && Array.isArray(matchData.games)) {
      const { winsA, winsB } = countGameWins(matchData.games);
      const neededWins = Math.ceil((matchData.games.length || 3) / 2);
      if (winsA >= neededWins) return { side: "A", nama: matchData.timA || "Tim A", winsA, winsB };
      if (winsB >= neededWins) return { side: "B", nama: matchData.timB || "Tim B", winsA, winsB };
    }
    const a = clampScore(matchData.skorA);
    const b = clampScore(matchData.skorB);
    if (a > b) return { side: "A", nama: matchData.timA || "Tim A", skorA: a, skorB: b };
    if (b > a) return { side: "B", nama: matchData.timB || "Tim B", skorA: a, skorB: b };
    return { side: "DRAW", nama: "Seri", skorA: a, skorB: b };
  }

  global.ArenaGuard = {
    version: "2026.12-upgraded",
    clampScore,
    ensureGamesArray,
    countGameWins,
    getActiveGameIndex,
    updateMatchScore,
    resolveMatchWinner
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
