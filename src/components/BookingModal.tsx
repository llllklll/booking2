import React, { useState, useEffect } from 'react';
import { 
  X, 
  Ticket, 
  Calendar, 
  Clock, 
  MapPin, 
  User as UserIcon, 
  Mail, 
  Hash, 
  Phone, 
  CheckCircle2, 
  Copy, 
  AlertCircle,
  ShieldCheck,
  Users,
  Clock3,
  Printer,
  Sparkles,
  Award,
  QrCode
} from 'lucide-react';
import { Booking, Session, User, WaitlistEntry } from '../types';
import { api } from '../lib/api';

interface BookingModalProps {
  session: Session | null;
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onBookingSuccess: (booking: Booking) => void;
  onWaitlistSuccess?: (waitlistEntry: WaitlistEntry) => void;
  onGoToBookings: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  session,
  isOpen,
  onClose,
  currentUser,
  onBookingSuccess,
  onWaitlistSuccess,
  onGoToBookings,
}) => {
  const [formData, setFormData] = useState({
    studentName: '',
    studentEmail: '',
    universityId: '',
    phoneNumber: '',
    termsAgreed: false,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [confirmedWaitlist, setConfirmedWaitlist] = useState<{ entry: WaitlistEntry; position?: number } | null>(null);
  const [copied, setCopied] = useState(false);

  const isFull = session ? session.bookedSeats >= session.totalSeats : false;

  // Autofill user details if logged in
  useEffect(() => {
    if (currentUser) {
      setFormData((prev) => ({
        ...prev,
        studentName: currentUser.name || '',
        studentEmail: currentUser.email || '',
        universityId: currentUser.universityId || '',
        phoneNumber: currentUser.phoneNumber || prev.phoneNumber,
      }));
    }
  }, [currentUser]);

  // Reset state when opening modal
  useEffect(() => {
    if (isOpen) {
      setConfirmedBooking(null);
      setConfirmedWaitlist(null);
      setErrorMessage('');
      setCopied(false);
    }
  }, [isOpen, session]);

  if (!isOpen || !session) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!formData.studentName.trim()) {
      setErrorMessage('يرجى إدخال الاسم الكامل');
      return;
    }
    if (!formData.studentEmail.trim() || !formData.studentEmail.includes('@')) {
      setErrorMessage('يرجى إدخال بريد إلكتروني صحيح');
      return;
    }
    if (!formData.universityId.trim()) {
      setErrorMessage('يرجى إدخال الرقم الجامعي');
      return;
    }
    if (!formData.phoneNumber.trim()) {
      setErrorMessage('يرجى إدخال رقم الجوال للتواصل');
      return;
    }
    if (!formData.termsAgreed) {
      setErrorMessage('يجب الموافقة على شروط الحجز والالتزام بالحضور');
      return;
    }

    setIsLoading(true);

    try {
      if (isFull) {
        // Join Waiting List
        const result = await api.joinWaitlist({
          sessionId: session.id,
          studentName: formData.studentName,
          studentEmail: formData.studentEmail,
          universityId: formData.universityId,
          phoneNumber: formData.phoneNumber,
        });

        if (result.success && result.waitlistEntry) {
          setConfirmedWaitlist({ entry: result.waitlistEntry, position: result.position });
          if (onWaitlistSuccess) {
            onWaitlistSuccess(result.waitlistEntry);
          }
        } else {
          setErrorMessage(result.error || 'تعذر الانضمام لقائمة الانتظار، يرجى المحاولة مرة أخرى');
        }
      } else {
        // Create normal booking
        const result = await api.createBooking({
          sessionId: session.id,
          studentName: formData.studentName,
          studentEmail: formData.studentEmail,
          universityId: formData.universityId,
          phoneNumber: formData.phoneNumber,
        });

        if (result.success && result.booking) {
          setConfirmedBooking(result.booking);
          onBookingSuccess(result.booking);
        } else {
          setErrorMessage(result.error || 'تعذر تأكيد الحجز، يرجى المحاولة مرة أخرى');
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'حدث خطأ في النظام أثناء إتمام الطلب');
    } finally {
      setIsLoading(false);
    }
  };

  const copyBookingCode = () => {
    if (confirmedBooking) {
      navigator.clipboard.writeText(confirmedBooking.bookingCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 my-8">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-5 sm:p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              isFull ? 'bg-amber-500/20 border border-amber-500/30 text-amber-400' : 'bg-blue-500/20 border border-blue-500/30 text-sky-400'
            }`}>
              {isFull ? <Users className="w-5 h-5" /> : <Ticket className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-bold text-lg text-white">
                {confirmedBooking
                  ? 'تأكيد الحجز'
                  : confirmedWaitlist
                  ? 'تأكيد الانضمام لقائمة الانتظار'
                  : isFull
                  ? 'الانضمام لقائمة الانتظار'
                  : 'حجز مقعد في الجلسة'}
              </h3>
              <p className="text-xs text-slate-300">
                أسبوع المستجدين 2026 • عمادة شؤون الطلاب
              </p>
            </div>
          </div>

          <button
            id="close-booking-modal-btn"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {confirmedBooking ? (
            /* --- SUCCESS CONFIRMED BOOKING SCREEN WITH BEAUTIFUL TICKET CARD --- */
            <div className="space-y-6 text-center">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-bold mb-2 shadow-2xs">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>تم تأكيد حجز مقعدك بنجاح في النظام</span>
                </div>
                <h4 className="text-2xl font-black text-slate-900">
                  بطاقة دخول وتأكيد الجلسة
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-md mx-auto">
                  يرجى الاحتفاظ برقم الحجز أو إبراز هذه البطاقة عند الحضور للجلسة في الموعد المحدد.
                </p>
              </div>

              {/* --- ELEGANT BOARDING PASS / TICKET CARD --- */}
              <div 
                id="printable-session-ticket"
                className="bg-gradient-to-b from-slate-900 to-slate-950 text-white rounded-3xl p-5 sm:p-6 text-right relative overflow-hidden shadow-xl border border-slate-800"
              >
                {/* Background decorative circles & watermark */}
                <div className="absolute -top-16 -left-16 w-36 h-36 bg-blue-600/15 rounded-full blur-2xl pointer-events-none" />
                <div className="absolute -bottom-16 -right-16 w-44 h-44 bg-emerald-600/10 rounded-full blur-2xl pointer-events-none" />

                {/* Ticket Top Header */}
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-4 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                      <Ticket className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold tracking-wider text-blue-400 block uppercase">
                        جلسات 1:1 الإرشادية الفردية
                      </span>
                      <h5 className="font-extrabold text-sm sm:text-base text-white">
                        الأسبوع الإرشادي والتهيئة الجامعية
                      </h5>
                    </div>
                  </div>

                  <div className="text-left bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-xl">
                    <span className="text-[9px] text-emerald-400 block font-bold">الحالة:</span>
                    <span className="text-xs font-black text-emerald-300 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 inline" />
                      مؤكد
                    </span>
                  </div>
                </div>

                {/* Guest / Speaker Information Banner */}
                <div className="bg-slate-800/70 border border-slate-700/60 rounded-2xl p-4 mb-4">
                  <span className="text-[10px] text-blue-400 font-bold block mb-1">الضيف والمستشار:</span>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <p className="font-black text-base sm:text-lg text-white">
                      {confirmedBooking.guestName}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {confirmedBooking.fields?.map((f, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-900/60 text-blue-200 border border-blue-700/50"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Grid Info: Student details + Schedule */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 text-xs">
                  {/* Student box */}
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold block flex items-center gap-1">
                      <UserIcon className="w-3 h-3 text-blue-400" />
                      بيانات الطالب:
                    </span>
                    <p className="font-bold text-white text-xs sm:text-sm">
                      {confirmedBooking.studentName}
                    </p>
                    <p className="text-slate-400 font-mono text-[11px]">
                      الرقم الجامعي: <span className="text-slate-200 font-bold">{confirmedBooking.universityId}</span>
                    </p>
                    {confirmedBooking.phoneNumber && (
                      <p className="text-slate-400 font-mono text-[11px]">
                        الجوال: <span className="text-slate-200">{confirmedBooking.phoneNumber}</span>
                      </p>
                    )}
                  </div>

                  {/* Timing & Location Box */}
                  <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold block flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-blue-400" />
                      الموعد والمكان:
                    </span>
                    <p className="font-bold text-slate-100 flex items-center gap-1.5">
                      <span>{confirmedBooking.dateLabel}</span>
                    </p>
                    <p className="text-blue-300 font-mono font-bold text-xs flex items-center gap-1.5 dir-ltr justify-end">
                      <Clock className="w-3 h-3 text-blue-400 shrink-0" />
                      <span>{confirmedBooking.timeLabel}</span>
                    </p>
                    <p className="text-slate-400 text-[11px] flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-rose-400 shrink-0" />
                      <span>{confirmedBooking.location}</span>
                    </p>
                  </div>
                </div>

                {/* Perforated ticket divider line */}
                <div className="relative my-4">
                  <div className="border-t-2 border-dashed border-slate-800" />
                  <div className="absolute -left-8 -top-3 w-6 h-6 bg-white rounded-full" />
                  <div className="absolute -right-8 -top-3 w-6 h-6 bg-white rounded-full" />
                </div>

                {/* Ticket Bottom Footer: Code & Simulated Barcode */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                  <div>
                    <span className="text-[10px] text-slate-400 block mb-0.5">رقم الحجز المرجعي (Booking Code):</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-xl text-blue-400 tracking-wider bg-slate-950 px-3.5 py-1.5 rounded-xl border border-slate-800 shadow-inner">
                        {confirmedBooking.bookingCode}
                      </span>
                      <button
                        onClick={copyBookingCode}
                        className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-colors cursor-pointer"
                        title="نسخ رقم الحجز"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-white/5 border border-white/10 px-3.5 py-2 rounded-2xl">
                    <QrCode className="w-8 h-8 text-slate-200" />
                    <div className="text-right text-[10px] text-slate-400 leading-tight font-mono">
                      <span className="text-slate-200 font-bold block">1:1 ADVISORY PASS</span>
                      <span>#2026-ORIENTATION</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  onClick={copyBookingCode}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copied ? 'تم نسخ رقم الحجز!' : 'نسخ رقم الحجز'}</span>
                </button>

                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
                  title="طباعة أو حفظ التذكرة كـ PDF"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-700" />
                  <span>طباعة / حفظ كـ PDF</span>
                </button>

                <button
                  onClick={() => {
                    onClose();
                    onGoToBookings();
                  }}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-md shadow-blue-600/20"
                >
                  <Ticket className="w-3.5 h-3.5" />
                  <span>عرض في قائمة حجوزاتي</span>
                </button>

                <button
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
                >
                  إغلاق
                </button>
              </div>
            </div>
          ) : confirmedWaitlist ? (
            /* --- SUCCESS WAITING LIST SCREEN --- */
            <div className="space-y-6 text-center">
              <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-2 border border-amber-200">
                <Clock3 className="w-9 h-9" />
              </div>

              <div>
                <h4 className="text-2xl font-black text-slate-900">
                  تمت إضافتك لقائمة الانتظار بنجاح!
                </h4>
                <p className="text-sm text-slate-600 mt-1">
                  ترتيبك الحالي في قائمة الانتظار هو: <strong className="text-amber-700 font-bold">#{confirmedWaitlist.position || 1}</strong>
                </p>
              </div>

              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 text-right">
                <p className="text-xs text-amber-900 leading-relaxed">
                  في حال قام أي طالب بإلغاء حجزه في هذه الجلسة، سيقوم النظام تلقائياً بترقية حجزك وتأكيد مقعدك وإشعارك في قائمة حجوزاتك.
                </p>
                <div className="mt-3 pt-3 border-t border-amber-200/60 text-xs text-slate-700 space-y-1">
                  <p>المرشد / الضيف: <strong>{session.guestName}</strong></p>
                  <p>الموعد: <strong>{session.dateLabel} ({session.startTimeStr} - {session.endTimeStr})</strong></p>
                  <p>الاسم: <strong>{formData.studentName}</strong></p>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => {
                    onClose();
                    onGoToBookings();
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-sm"
                >
                  عرض قائمة الانتظار وحجوزاتي
                </button>
              </div>
            </div>
          ) : (
            /* --- FORM SCREEN --- */
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Selected Session Info Summary Box */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-right">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                    الجلسة المختارة
                  </span>
                  {isFull ? (
                    <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 flex items-center gap-1">
                      <Clock3 className="w-3 h-3 text-amber-600" />
                      المقاعد ممتلئة (قائمة انتظار)
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      متبقي {session.totalSeats - session.bookedSeats} مقاعد
                    </span>
                  )}
                </div>

                <h4 className="font-extrabold text-base text-slate-900 mt-2">
                  {session.guestName}
                </h4>
                <p className="text-xs text-slate-600 mt-0.5">
                  المجال: {session.fields.join('، ')}
                </p>

                <div className="grid grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-slate-200 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>{session.dateLabel}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="font-mono dir-ltr">{session.startTimeStr} - {session.endTimeStr}</span>
                  </div>
                  <div className="flex items-center gap-1.5 col-span-2">
                    <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>{session.location}</span>
                  </div>
                </div>
              </div>

              {/* Waiting list explanation if full */}
              {isFull && (
                <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs leading-relaxed flex items-start gap-2 text-right">
                  <Clock3 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    اكتملت مقاعد هذه الجلسة. عند تسجيلك ستتم إضافتك مباشرة إلى <strong>قائمة الانتظار</strong> وستحصل على أولوية الترقية التلقائية فور تحرير أي مقعد.
                  </span>
                </div>
              )}

              {/* Error Message */}
              {errorMessage && (
                <div className="flex items-start gap-2 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Student Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 text-right">
                  الاسم الكامل (رباعي) *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    id="booking-input-name"
                    value={formData.studentName}
                    onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                    placeholder="مثال: فيصل محمد أحمد الغامدي"
                    className="w-full px-3.5 py-2.5 pr-10 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-hidden transition-all text-right"
                  />
                  <UserIcon className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                </div>
              </div>

              {/* Student University ID & Mobile Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 text-right">
                    الرقم الجامعي *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      id="booking-input-universityId"
                      value={formData.universityId}
                      onChange={(e) => setFormData({ ...formData, universityId: e.target.value })}
                      placeholder="مثال: 44310982"
                      className="w-full px-3.5 py-2.5 pr-10 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-hidden transition-all text-right font-mono"
                    />
                    <Hash className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 text-right">
                    رقم الجوال *
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      id="booking-input-phone"
                      value={formData.phoneNumber}
                      onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                      placeholder="مثال: 0551234567"
                      className="w-full px-3.5 py-2.5 pr-10 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-hidden transition-all text-right font-mono"
                    />
                    <Phone className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                  </div>
                </div>
              </div>

              {/* Student Email */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 text-right">
                  البريد الإلكتروني الجامعي أو الشخصي *
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    id="booking-input-email"
                    value={formData.studentEmail}
                    onChange={(e) => setFormData({ ...formData, studentEmail: e.target.value })}
                    placeholder="student@stu.edu.sa"
                    className="w-full px-3.5 py-2.5 pr-10 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-hidden transition-all text-right font-mono"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                </div>
              </div>

              {/* Terms & Conditions Checkbox */}
              <div className="flex items-start gap-2.5 pt-2">
                <input
                  type="checkbox"
                  id="booking-terms-checkbox"
                  checked={formData.termsAgreed}
                  onChange={(e) => setFormData({ ...formData, termsAgreed: e.target.checked })}
                  className="mt-1 w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                />
                <label htmlFor="booking-terms-checkbox" className="text-xs text-slate-600 leading-relaxed text-right cursor-pointer select-none">
                  أوافق على شروط الحجز والالتزام بالحضور في الموعد المحدد في عمادة شؤون الطلاب.
                </label>
              </div>

              {/* Submit Button */}
              <div className="pt-3">
                <button
                  type="submit"
                  id="confirm-booking-submit-btn"
                  disabled={isLoading}
                  className={`w-full py-3.5 px-4 rounded-xl text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    isFull
                      ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20'
                      : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20'
                  } disabled:bg-slate-300`}
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>{isFull ? 'جارِ الانضمام لقائمة الانتظار...' : 'جارِ تأكيد الحجز...'}</span>
                    </>
                  ) : isFull ? (
                    <>
                      <Users className="w-4 h-4" />
                      <span>الانضمام إلى قائمة الانتظار</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>تأكيد الحجز</span>
                    </>
                  )}
                </button>
              </div>

            </form>
          )}
        </div>
      </div>
    </div>
  );
};
