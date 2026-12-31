import { useState, useEffect } from 'react';
import { Star, Check, X, Trash2, Loader2, MessageSquare } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Review } from '../../types/toy';

export default function ReviewManagement() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved'>('pending');
  const [actioningId, setActioningId] = useState<string | null>(null);

  useEffect(() => {
    fetchReviews();
  }, [filter]);

  async function fetchReviews() {
    setLoading(true);
    try {
      let query = supabase.from('reviews').select('*').order('created_at', { ascending: false });
      if (filter === 'pending') query = query.eq('is_approved', false);
      if (filter === 'approved') query = query.eq('is_approved', true);

      const { data, error } = await query;
      if (error) throw error;
      setReviews(data || []);
    } catch (err) {
      console.error('Error fetching reviews:', err);
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }

  async function toggleApproval(review: Review) {
    setActioningId(review.id);
    try {
      const { error } = await supabase
        .from('reviews')
        .update({ is_approved: !review.is_approved, updated_at: new Date().toISOString() })
        .eq('id', review.id);

      if (error) throw error;
      await fetchReviews();
    } catch (err) {
      console.error('Error updating review:', err);
      alert('Failed to update review. Make sure you are signed in as admin.');
    } finally {
      setActioningId(null);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this review?')) return;
    setActioningId(id);
    try {
      const { error } = await supabase.from('reviews').delete().eq('id', id);
      if (error) throw error;
      await fetchReviews();
    } catch (err) {
      console.error('Error deleting review:', err);
      alert('Failed to delete review. Make sure you are signed in as admin.');
    } finally {
      setActioningId(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h2 className="text-3xl font-bold text-[#001F3F]">Review Management</h2>
        <div className="flex gap-2">
          {(['pending', 'approved', 'all'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold capitalize transition-colors ${
                filter === f
                  ? 'bg-[#007BFF] text-white'
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12 text-gray-500">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          Loading reviews...
        </div>
      ) : reviews.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No {filter !== 'all' ? filter + ' ' : ''}reviews found.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div
              key={review.id}
              className={`bg-white rounded-lg shadow-md p-5 border-l-4 ${
                review.is_approved ? 'border-green-500' : 'border-yellow-500'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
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
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        review.is_approved
                          ? 'bg-green-100 text-green-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {review.is_approved ? 'Approved' : 'Pending'}
                    </span>
                  </div>

                  {review.title && (
                    <p className="font-semibold text-[#0f1111] mb-1">{review.title}</p>
                  )}
                  {review.body && <p className="text-sm text-gray-700 mb-2">{review.body}</p>}
                  <div className="text-xs text-gray-500">
                    <span className="font-medium">{review.user_name || 'Anonymous'}</span>
                    {' · '}
                    {review.user_email || 'No email'}
                    {' · '}
                    {new Date(review.created_at).toLocaleDateString()}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => toggleApproval(review)}
                    disabled={actioningId === review.id}
                    className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 ${
                      review.is_approved
                        ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                        : 'bg-green-500 text-white hover:bg-green-600'
                    }`}
                    title={review.is_approved ? 'Unapprove' : 'Approve'}
                  >
                    {actioningId === review.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : review.is_approved ? (
                      <X className="w-4 h-4" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                    <span className="hidden sm:inline">
                      {review.is_approved ? 'Unapprove' : 'Approve'}
                    </span>
                  </button>
                  <button
                    onClick={() => handleDelete(review.id)}
                    disabled={actioningId === review.id}
                    className="inline-flex items-center px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50"
                    title="Delete review"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
