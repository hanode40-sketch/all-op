/* ترجمة طلبات السائقين */
NWI18N.add({
  'طلبات السائقين · منصة إدارة العمليات': 'Driver Requests · Operations Management Platform', '📥 طلبات السائقين': '📥 Driver Requests',
  'الإجازات والشكاوي والاقتراحات اللي يرفعها السائقين من صفحة «رحلاتي»': 'Leave requests, complaints and suggestions drivers send from the “My Trips” page',
  '↻ تحديث': '↻ Refresh', '⏳ قيد المراجعة': '⏳ Under review', '📋 الكل': '📋 All', 'الكل': 'All', '🌴 إجازة': '🌴 Leave', '📣 شكوى': '📣 Complaint', '💡 اقتراح': '💡 Suggestion',
  'قيد المراجعة': 'Under review', 'مقبول': 'Approved', 'مرفوض': 'Rejected', '✓ قبول': '✓ Approve', '✗ رفض': '✗ Reject', '📎 عرض المرفق': '📎 View attachment', '📎 تعذّر فتح المرفق': '📎 Could not open attachment',
  '✅ ما فيه طلبات قيد المراجعة': '✅ No requests under review', 'ما فيه طلبات': 'No requests', '⏳ جاري التحميل...': '⏳ Loading...',
  'إجازة سنوية': 'Annual leave', 'إجازة مرضية': 'Sick leave', 'إجازة اضطرارية': 'Emergency leave', 'توزيع الرحلات والراحات': 'Trip & rest allocation', 'السكن': 'Housing', 'الحافلة': 'Bus',
  'مشرف / مرحّل / زميل': 'Supervisor / dispatcher / colleague', 'الراتب والبدلات': 'Salary & allowances', 'أخرى': 'Other',
  'عند القبول: حالة السائق تتحول للإجازة تلقائياً يوم بدايتها، وتظهر في «الإجازات والاستعداد».': 'On approval: the driver’s status switches to leave automatically on its start date, and it shows in “Leaves & Standby”.',
  '🔒 مراجعة طلبات السائقين للمدراء ومشرف التخطيط ومشرفي الكراجات': '🔒 Driver requests are reviewed by managers, the planning supervisor and depot supervisors'
}, [
  [/^(🌴|📣|💡) (إجازة|شكوى|اقتراح)(?: — (.+))?$/, (m, i, t, s) => i + ' ' + ({ 'إجازة': 'Leave', 'شكوى': 'Complaint', 'اقتراح': 'Suggestion' }[t]) + (s ? ' — ' + (NWI18N.t(s)) : '')],
  [/^\((\d+) يوم\)$/, '($1 days)'], [/^⚠️ عنده (\d+) واجب في الروستر خلال هالفترة:$/, '⚠️ Has $1 duties in the roster during this period:'],
  [/^🌴 انطبقت على حالة السائق$/, '🌴 Applied to driver status']
]);
