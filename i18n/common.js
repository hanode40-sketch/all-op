/* عبارات مشتركة بين البرامج (كراجات، حالات السائقين، أزرار عامة) */
NWI18N.add({
  'نورث ويست باص · منصة إدارة العمليات': 'Northwest Bus · Operations Management Platform', '🏠 إدارة سكن السائقين': '🏠 Driver Accommodation Management', 'إدارة السائقين': 'Drivers Management',
  'الرئيسية': 'Home', 'منصة إدارة العمليات': 'Operations Management Platform', 'جاري التحميل': 'Loading', 'جاري التحميل…': 'Loading…', 'جاري التحميل...': 'Loading...',
  'الشميسي': 'Shumaysi', 'المدينة': 'Madinah', 'تبوك': 'Tabuk', 'الرياض': 'Riyadh', 'جازان': 'Jazan', 'خميس مشيط': 'Khamis Mushait', 'البشائر': 'Al Bashayer',
  'بريدة': 'Buraydah', 'حائل': 'Hail', 'غير محدد': 'Unassigned', 'كل الكراجات': 'All depots', 'الكراج': 'Depot', 'الكراجات': 'Depots',
  'على رأس العمل': 'Operation', 'إجازة سنوية': 'Annual Leave', 'إجازة اضطرارية': 'Emergency Leave', 'إجازة مرضية': 'Sick Leave', 'لم يعد من الإجازة': 'Not Returned',
  'موقوف عن العمل': 'Suspended', 'هروب': 'Absconding', 'إنهاء خدمات': 'Termination', 'إجازة': 'Leave', 'استعداد': 'Standby', 'راحة': 'Rest',
  'حفظ': 'Save', 'إلغاء': 'Cancel', 'إغلاق': 'Close', 'حذف': 'Delete', 'تعديل': 'Edit', 'إضافة': 'Add', 'تأكيد': 'Confirm', 'بحث': 'Search', 'فتح': 'Open',
  'طباعة': 'Print', 'تصدير': 'Export', 'تحديث': 'Refresh', 'الكل': 'All', 'نعم': 'Yes', 'لا': 'No', 'من': 'from', 'إلى': 'to', 'في': 'in',
  'التاريخ': 'Date', 'الوقت': 'Time', 'الحالة': 'Status', 'ملاحظة': 'Note', 'ملاحظة (اختياري)': 'Note (optional)', 'السبب': 'Reason', 'بواسطة': 'by',
  'السائق': 'Driver', 'السائقين': 'Drivers', 'سائق': 'driver(s)', 'الجوال': 'Mobile', 'الإقامة': 'Iqama', 'رقم الإقامة': 'Iqama No.', 'الجنسية': 'Nationality',
  'الرقم الوظيفي': 'Employee No.', 'رحلة': 'trip(s)', 'اليوم': 'Today', 'يوم': 'days', 'أيام': 'days', 'تم الحفظ': 'Saved', 'جاري الحفظ': 'Saving', 'جاري الحفظ…': 'Saving…',
  'خطأ': 'Error', 'غير معروف': 'unknown', 'تعذر الاتصال': 'Connection failed', 'ما عندك صلاحية لهذي العملية': 'You do not have permission for this action',
  'انتهت الجلسة — سجّل دخول من جديد': 'Session expired — please sign in again', 'المدير': 'Manager', 'المشرف': 'Supervisor', 'مدير': 'Manager', 'مشرف': 'Supervisor',
  'يناير': 'January', 'فبراير': 'February', 'مارس': 'March', 'أبريل': 'April', 'مايو': 'May', 'يونيو': 'June', 'يوليو': 'July', 'أغسطس': 'August',
  'سبتمبر': 'September', 'أكتوبر': 'October', 'نوفمبر': 'November', 'ديسمبر': 'December', 'من تاريخ': 'From date', 'إلى تاريخ': 'To date',
  'مرحّل': 'Dispatcher', 'مرحل': 'Dispatcher', 'موظف': 'Employee', 'مشرف الجودة': 'Quality Supervisor', 'مشرف التخطيط': 'Planning Supervisor', 'مشرف المخالفات المرورية': 'Traffic Violations Supervisor', 'جودة': 'Quality', 'علاقات حكومية': 'Government Relations', 'مدير تنفيذي': 'Executive Manager'
});
/* أعداد شائعة: «3 رحلة» ← «3 trips» (قبل ترجمة الكلمات) */
NWI18N.add({}, [
  [/(\d+)\s*(?:رحلة|رحلات)(?![\u0621-\u064A]|\s+[\u0621-\u064A])/g, '$1 trips', 1], [/(\d+)\s*(?:حافلة|حافلات)(?![\u0621-\u064A]|\s+[\u0621-\u064A])/g, '$1 buses', 1],
  [/(\d+)\s*(?:محطة|محطات)(?![\u0621-\u064A]|\s+[\u0621-\u064A])/g, '$1 stops', 1], [/(\d+)\s*(?:واجب|واجبات)(?![\u0621-\u064A]|\s+[\u0621-\u064A])/g, '$1 duties', 1],
  [/(\d+)\s*(?:كابتن|كباتن)(?![\u0621-\u064A]|\s+[\u0621-\u064A])/g, '$1 captains', 1], [/(\d+)\s*(?:يوم|أيام)(?![\u0621-\u064A]|\s+[\u0621-\u064A])/g, '$1 days', 1],
  [/(\d+)\s*(?:مرة|مرات)(?![\u0621-\u064A]|\s+[\u0621-\u064A])/g, '$1 times', 1], [/(\d+)\s*(?:دقيقة|دقائق)(?![\u0621-\u064A]|\s+[\u0621-\u064A])/g, '$1 min', 1],
  [/(\d+)\s*(?:ساعة|ساعات)(?![\u0621-\u064A]|\s+[\u0621-\u064A])/g, '$1 h', 1], [/(\d+)\s*(?:موظف|موظفين)(?![\u0621-\u064A]|\s+[\u0621-\u064A])/g, '$1 employees', 1],
  [/(\d+)\s*(?:بلاغ|بلاغات)(?![\u0621-\u064A]|\s+[\u0621-\u064A])/g, '$1 reports', 1], [/(\d+)\s*(?:مخالفة|مخالفات)(?![\u0621-\u064A]|\s+[\u0621-\u064A])/g, '$1 violations', 1],
  [/(\d+)\s*(?:سائق|سائقين)(?![\u0621-\u064A]|\s+[\u0621-\u064A])/g, '$1 drivers', 1]
]);

NWI18N.add({"📋 سجل الأسطول": "📋 Fleet Register", "سجل الأسطول": "Fleet Register", "🚍 إدارة الأسطول": "🚍 Fleet Management", "إدارة الأسطول": "Fleet Management"});
