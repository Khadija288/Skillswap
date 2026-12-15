const Exchange = require('../models/Exchange');

/**
 * Compute per-user reputation stats (completed swaps, average rating, rating count, reviews)
 * from completed exchanges.
 */
async function getReputationMap(userIds = null) {
  const filter = { status: 'completed' };
  const exchanges = await Exchange.find(filter)
    .populate('requester', 'name department')
    .populate('recipient', 'name department')
    .lean();

  const map = {};
  const ensure = (id) => {
    const key = String(id);
    if (!map[key]) map[key] = { completedSwaps: 0, ratingSum: 0, ratingCount: 0, reviews: [] };
    return map[key];
  };

  if (Array.isArray(userIds)) {
    userIds.forEach((id) => ensure(id));
  }

  for (const ex of exchanges) {
    const reqId = String(ex.requester?._id || ex.requester);
    const recId = String(ex.recipient?._id || ex.recipient);
    ensure(reqId).completedSwaps += 1;
    ensure(recId).completedSwaps += 1;

    for (const fb of ex.feedback || []) {
      const fromId = String(fb.from);
      // Feedback left by requester rates recipient, and vice versa
      const targetId = fromId === reqId ? recId : reqId;
      const fromUser = fromId === reqId ? ex.requester : ex.recipient;
      const entry = ensure(targetId);
      entry.ratingSum += fb.rating;
      entry.ratingCount += 1;
      entry.reviews.push({
        fromName: fromUser?.name || 'Student',
        fromDepartment: fromUser?.department || '',
        rating: fb.rating,
        comment: fb.comment || '',
        skillTaught: fromId === reqId ? ex.requestedSkill : ex.offeredSkill,
        createdAt: fb.createdAt || ex.updatedAt,
      });
    }
  }

  const out = {};
  for (const [id, v] of Object.entries(map)) {
    out[id] = {
      completedSwaps: v.completedSwaps,
      ratingCount: v.ratingCount,
      avgRating: v.ratingCount > 0 ? Number((v.ratingSum / v.ratingCount).toFixed(1)) : null,
      reviews: v.reviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6),
    };
  }
  return out;
}

module.exports = { getReputationMap };
