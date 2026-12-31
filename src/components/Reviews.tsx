import { useState, useEffect } from 'react';
import { Star, ThumbsUp, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Review } from '../types/toy';

interface ReviewsProps {
  toyId: string;
}

export default function Reviews({ toyId }: ReviewsProps) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    rating: 5,
    title: '',
    body: '',
  });

  useEffect(() => {
    fetchReviews();
  }, [toyId]);

  async function fetchReviews() {
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .eq('toy_id', toyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReviews(data || []);
    } catch {
      // table may not exist yet or RLS restricts — show empty
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      setError('Please sign in to leave a review.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const { error } = await supabase.from('reviews').insert({
        toy_id: toyId,
        user_id: user.id,
        user_email: user.email ?? null,
        user_name: (user.user_metadata?.full_name as string) || (user.email ?? 'Anonymous'),
        rating: formData.rating,
        title: formData.title || null,
        body: formData.body || null,
        is_approved: false,
      });

      if (error) throw error;

      setShowForm(false);
      setFormData({ rating: 5, title: '', body: '' });
      await fetchReviews();
    } catch (err: any) {
      setError(err.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  }

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  return (
    <div className="mt-8 border-t border-gray-200 pt-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-[#0f1111]">
          Customer Reviews {avgRating && `(${avgRating} ★, ${reviews.length})`}
        </h3>
        {user && !showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="text-sm font-semibold text-[#007BFF] hover:text-[#0056b3] transition-colors"
          >
            Write a review
          </button>
        )}
      </div>

      {!user && (
        <p className="text-sm text-gray-500 mb-4">
          <a href="/login" className="text-[#007BFF] hover:underline">Sign in</a> to write a review.
        </p>
      )}

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
          {error}
        </div>
      )}

      {showForm && user && (
        <form onSubmit={handleSubmit} className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Your Rating</label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setFormData({ ...formData, rating: n })}
                  className="p-1"
                >
                  <Star
                    className={`w-6 h-6 ${
                      n <= formData.rating
                        ? 'fill-[#ffa41c] text-[#ffa41c]'
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Title (optional)</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Summarize your experience"
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-[#007BFF]"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Review (optional)</label>
            <textarea
              value={formData.body}
              onChange={(e) => setFormData({ ...formData, body: e.target.value })}
              rows={3}
              placeholder="What did you like or dislike?"
              className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-[#007BFF]"
            />
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#FF6B35] hover:bg-[#E85A2A] text-white font-semibold rounded transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Submit Review
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-5 py-2 border border-gray-300 rounded hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
          </div>
          <p className="text-xs text-gray-500">
            Reviews are reviewed by our team before appearing publicly.
          </p>
        </form>
      )}

      {loading ? (
        <div className="text-sm text-gray-500">Loading reviews...</div>
      ) : reviews.length === 0 ? (
        <div className="text-sm text-gray-500 flex items-center gap-2 py-4">
          <ThumbsUp className="w-5 h-5 text-gray-400" />
          No reviews yet. Be the first to review this product!
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="border-b border-gray-100 pb-4 last:border-0">
              <div className="flex items-center gap-2 mb-1">
                <div className="flex items-center">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`w-4 h-4 ${
                        n <= review.rating
                          ? 'fill-[#ffa41c] text-[#ffa41c]'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                </div>
                {review.is_approved === false && (
                  <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-medium">
                    Pending approval
                  </span>
                )}
              </div>
              {review.title && (
                <p className="font-semibold text-sm text-[#0f1111] mb-1">{review.title}</p>
              )}
              {review.body && <p className="text-sm text-gray-700 mb-1">{review.body}</p>}
              <p className="text-xs text-gray-500">
                {review.user_name || 'Anonymous'} · {new Date(review.created_at).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
