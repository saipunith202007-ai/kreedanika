import { useState, useEffect } from 'react';
import { Send, Mail, Clock, Users, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Campaign {
  id: string;
  name: string;
  subject: string;
  body_html: string;
  recipient_count: number;
  status: string;
  sent_at: string | null;
  created_at: string;
}

export default function EmailCampaignManagement() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showComposer, setShowComposer] = useState(false);
  const [sending, setSending] = useState(false);
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [message, setMessage] = useState('');

  const [form, setForm] = useState({
    name: '',
    subject: '',
    body_html: '',
  });

  useEffect(() => {
    loadCampaigns();
    loadSubscriberCount();
  }, []);

  async function loadCampaigns() {
    const { data } = await supabase
      .from('email_campaigns')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setCampaigns(data);
    setLoading(false);
  }

  async function loadSubscriberCount() {
    const { count } = await supabase
      .from('customers')
      .select('id', { count: 'exact', head: true })
      .eq('marketing_opt_in', true);
    setSubscriberCount(count || 0);
  }

  async function saveDraft() {
    if (!form.name.trim() || !form.subject.trim()) return;
    await supabase.from('email_campaigns').insert({
      name: form.name,
      subject: form.subject,
      body_html: form.body_html,
      status: 'draft',
    });
    setForm({ name: '', subject: '', body_html: '' });
    setShowComposer(false);
    loadCampaigns();
    setMessage('Campaign saved as draft');
    setTimeout(() => setMessage(''), 3000);
  }

  async function sendCampaign() {
    if (!form.name.trim() || !form.subject.trim() || !form.body_html.trim()) {
      setMessage('Please fill in all fields');
      return;
    }

    setSending(true);
    setMessage('');

    const { data: campaign, error: createErr } = await supabase
      .from('email_campaigns')
      .insert({
        name: form.name,
        subject: form.subject,
        body_html: form.body_html,
        status: 'sent',
        recipient_count: subscriberCount,
        sent_at: new Date().toISOString(),
      })
      .select('id')
      .single();

    if (createErr || !campaign) {
      setMessage('Failed to create campaign');
      setSending(false);
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await supabase.functions.invoke('send-email', {
        body: {
          campaign_id: campaign.id,
          subject: form.subject,
          body_html: form.body_html,
        },
        headers: { Authorization: `Bearer ${session?.access_token}` },
      });

      if (response.error) {
        setMessage('Campaign saved. Email sending requires GMAIL_USER and GMAIL_APP_PASSWORD to be configured.');
      } else {
        setMessage('Campaign sent successfully!');
      }
    } catch {
      setMessage('Campaign saved. Email delivery will be attempted when the send-email function is configured.');
    }

    setForm({ name: '', subject: '', body_html: '' });
    setShowComposer(false);
    setSending(false);
    loadCampaigns();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-[#001F3F]">Email Campaigns</h2>
        <button
          onClick={() => setShowComposer(!showComposer)}
          className="flex items-center gap-2 px-4 py-2 bg-[#FF6B35] text-white rounded-lg font-bold hover:bg-[#E85A2A] transition-colors"
        >
          <Mail className="w-4 h-4" />
          New Campaign
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-6 flex items-center gap-3">
        <Users className="w-5 h-5 text-blue-600 flex-shrink-0" />
        <p className="text-sm text-blue-700 font-semibold">
          {subscriberCount} subscribed customer{subscriberCount !== 1 ? 's' : ''} will receive your campaigns
        </p>
      </div>

      {message && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-green-600" />
          <p className="text-sm text-green-700 font-semibold">{message}</p>
        </div>
      )}

      {showComposer && (
        <div className="bg-white border-2 border-[#FFD700] rounded-xl p-6 mb-6">
          <h3 className="text-lg font-bold text-[#001F3F] mb-4">Compose Campaign</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Campaign Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6B35]"
                placeholder="e.g., Summer Sale Announcement"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Email Subject</label>
              <input
                type="text"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6B35]"
                placeholder="e.g., Special Deals Just for You!"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Email Body (HTML)</label>
              <textarea
                value={form.body_html}
                onChange={(e) => setForm({ ...form, body_html: e.target.value })}
                rows={10}
                className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-[#FF6B35] font-mono text-sm"
                placeholder="<h1>Hello!</h1><p>Check out our latest deals...</p>"
              />
            </div>
            {form.body_html && (
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Preview</label>
                <div className="border-2 border-gray-200 rounded-lg p-4 bg-white max-h-60 overflow-y-auto" dangerouslySetInnerHTML={{ __html: form.body_html }} />
              </div>
            )}
            <div className="flex gap-3">
              <button
                onClick={sendCampaign}
                disabled={sending}
                className="flex items-center gap-2 px-6 py-2 bg-[#FF6B35] text-white rounded-lg font-bold hover:bg-[#E85A2A] disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {sending ? 'Sending...' : `Send to ${subscriberCount} Subscribers`}
              </button>
              <button onClick={saveDraft} className="px-6 py-2 bg-gray-200 rounded-lg font-bold hover:bg-gray-300">
                Save Draft
              </button>
              <button onClick={() => setShowComposer(false)} className="px-6 py-2 text-gray-600 font-bold hover:text-gray-800">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-gray-500">Loading campaigns...</p>
      ) : campaigns.length === 0 ? (
        <div className="bg-gray-50 rounded-xl p-8 text-center">
          <Mail className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-semibold">No campaigns yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map((campaign) => (
            <div key={campaign.id} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-[#001F3F]">{campaign.name}</h4>
                <p className="text-sm text-gray-500 truncate">Subject: {campaign.subject}</p>
              </div>
              <div className="flex items-center gap-4 ml-4">
                {campaign.status === 'sent' ? (
                  <div className="flex items-center gap-1.5 text-green-600">
                    <Send className="w-4 h-4" />
                    <span className="text-sm font-semibold">{campaign.recipient_count} sent</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-gray-400">
                    <Clock className="w-4 h-4" />
                    <span className="text-sm font-semibold">Draft</span>
                  </div>
                )}
                <span className="text-xs text-gray-400">
                  {new Date(campaign.sent_at || campaign.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
