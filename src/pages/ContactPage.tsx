import { useState } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { Mail, Send, Loader2 } from 'lucide-react';
import { MessageCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';

function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const { error: insertError } = await supabase
        .from('contact_messages')
        .insert({
          name: form.name,
          email: form.email,
          phone: form.phone || null,
          message: form.message,
        });

      if (insertError) throw insertError;

      setSubmitted(true);
      setForm({ name: '', email: '', phone: '', message: '' });
    } catch (err) {
      console.error('Error submitting contact form:', err);
      setError('Something went wrong. Please try again or email us directly.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <main className="flex-1 py-12 px-4">
        <div className="max-w-2xl mx-auto">

          {/* Header */}
          <div className="text-center mb-10">
            <h1 className="text-4xl font-display font-extrabold text-[#001F3F] mb-4">Contact Us</h1>
            <div className="w-16 h-1 bg-[#FFD700] mx-auto rounded-full" />
          </div>

          {/* Intro text */}
          <p className="text-gray-700 text-base leading-relaxed mb-10 font-semibold">
            At Kreedanika, our customers are at the heart of everything we do. Our goal is to make sure every Kreedanika experience is enjoyable, seamless, and memorable. Whether you have a question, suggestion, compliment, or concern, we truly value your feedback. Please feel free to reach out to us anytime, and our team will be happy to assist you as soon as possible!
          </p>

          {/* Contact details */}
          <div className="mb-8">
            <h2 className="text-2xl font-display font-extrabold text-[#001F3F] mb-5">Contact Us at :</h2>

            <div className="flex flex-col gap-3">
              <a
                href="https://wa.me/919032363344"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 text-gray-800 font-semibold hover:text-[#FF6B35] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#25D366] flex-shrink-0" />
                WhatsApp - +91 90323 63344
              </a>
              <a
                href="https://mail.google.com/mail/?view=cm&fs=1&to=kreedanika@gmail.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 text-gray-800 font-semibold hover:text-[#FF6B35] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#FF6B35] flex-shrink-0" />
                Email - kreedanika@gmail.com
              </a>
              <p className="text-gray-700 font-semibold ml-7">Or fill the form below -</p>
            </div>
          </div>

          {/* Success banner */}
          {submitted && (
            <div className="mb-6 bg-green-50 border border-green-200 text-green-800 px-5 py-4 rounded-xl font-semibold text-sm">
              Your message was sent! We'll get back to you soon.
            </div>
          )}

          {/* Error banner */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-800 px-5 py-4 rounded-xl font-semibold text-sm">
              {error}
            </div>
          )}

          {/* Contact form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                name="name"
                placeholder="Name"
                value={form.name}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-800 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-[#FFD700] focus:border-[#FFD700] transition-all placeholder:text-gray-400 placeholder:font-normal"
              />
              <input
                type="email"
                name="email"
                placeholder="Email"
                value={form.email}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-800 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-[#FFD700] focus:border-[#FFD700] transition-all placeholder:text-gray-400 placeholder:font-normal"
              />
            </div>

            <input
              type="tel"
              name="phone"
              placeholder="Phone Number"
              value={form.phone}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-800 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-[#FFD700] focus:border-[#FFD700] transition-all placeholder:text-gray-400 placeholder:font-normal"
            />

            <textarea
              name="message"
              placeholder="Message"
              value={form.message}
              onChange={handleChange}
              required
              rows={5}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-800 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-[#FFD700] focus:border-[#FFD700] transition-all resize-y placeholder:text-gray-400 placeholder:font-normal"
            />

            <div>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 bg-[#FFD700] hover:bg-[#FF6B35] text-[#001F3F] hover:text-white px-7 py-3 rounded-lg font-bold text-sm transition-all shadow-md hover:shadow-lg active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                {submitting ? 'Sending...' : 'Send'}
              </button>
            </div>
          </form>

        </div>
      </main>

      <Footer />
    </div>
  );
}

export default ContactPage;
