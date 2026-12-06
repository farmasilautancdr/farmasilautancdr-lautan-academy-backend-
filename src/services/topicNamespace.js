import { pool } from '../config/db.js';

// Module Quiz (standard_questions), quiz-required Content (eLearning), and
// Video Training all write into the same `results` table with no `source`
// column to tell them apart (see frontend's useCpdHours.js) — the only way
// the dashboards (SupervisorDashboard.vue, SupervisorStaffComparisonView.vue,
// AreaManagerReviewsView.vue) know which bucket a result belongs to is by
// matching its free-text Topic against video_trainings/content.topic. Reusing
// the exact same topic string across two of these silently misfiles every
// attempt under it into whichever bucket the frontend checks, with no error
// anywhere — the actual incident this guards against: a Content entry named
// identically to an existing Module Quiz topic made every Module Quiz
// attempt on that topic disappear from Module Quiz Review and reappear under
// eLearning instead. Call this wherever a topic string is about to become
// newly quiz-bearing in one of the three tables, before the insert/update —
// NOT on every edit of an already-established topic (see call sites).
export async function findTopicCollision(topic, { exclude } = {}) {
  if (exclude !== 'standard_questions') {
    const { rows } = await pool.query('select 1 from standard_questions where topic = $1 limit 1', [topic]);
    if (rows.length) return 'a Module Quiz topic';
  }
  if (exclude !== 'content') {
    const { rows } = await pool.query('select 1 from content where topic = $1 and quiz_required limit 1', [topic]);
    if (rows.length) return 'a Content/eLearning quiz topic';
  }
  if (exclude !== 'video_trainings') {
    const { rows } = await pool.query('select 1 from video_trainings where topic = $1 limit 1', [topic]);
    if (rows.length) return 'a Video Training topic';
  }
  return null;
}

export function collisionError(topic, collision) {
  return `Can't use topic "${topic}" — it's already ${collision}. Module Quiz, Content quiz, and Video Training results share one table with no way to tell attempts apart except the topic name, so each must be unique across all three. Pick a different topic name.`;
}
