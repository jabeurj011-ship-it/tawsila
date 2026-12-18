```javascript
window.TAWSILA_DATA = {
  GABES_CENTER: [33.8815, 10.0982],

  GABES_PLACES: [
    { id: 'center', name: 'قابس المدينة (وسط البلاد)', coords: [33.8815, 10.0982], distFromCenter: 1.5, airport: false },
    { id: 'louage_st', name: 'محطة اللواجات (نهج إشبيلية)', coords: [33.8868, 10.0938], distFromCenter: 2.5, airport: false },
    { id: 'jara', name: 'سوق جارة التاريخي', coords: [33.8802, 10.0885], distFromCenter: 2.0, airport: false },
    { id: 'corniche', name: 'كورنيش وشاطئ قابس', coords: [33.8902, 10.1062], distFromCenter: 3.0, airport: false },
    { id: 'univ', name: 'المركب الجامعي بشط السلام', coords: [33.9025, 10.0725], distFromCenter: 5.5, airport: false },
    { id: 'hospital', name: 'المستشفى الجامعي بقابس', coords: [33.8725, 10.0840], distFromCenter: 3.5, airport: false },
    { id: 'port', name: 'الميناء التجاري (غنوش)', coords: [33.9300, 10.0680], distFromCenter: 8.5, airport: false },
    { id: 'airport', name: 'مطار قابس-مطماطة الدولي', coords: [33.7330, 9.9195], distFromCenter: 26.0, airport: true },
  ],

  TAXI_TIERS: [
    { id: 'basic', name: 'عادي (Basic)', desc: 'تاكسي فردي اقتصادي', base: 5.0, mult: 1.10, perKm: 0.95 },
    { id: 'confort', name: 'مريح (Confort)', desc: 'سيارة أوسع ومكيّفة', base: 6.0, mult: 1.20, perKm: 1.05 },
    { id: 'confort_plus', name: 'عائلي (Confort+)', desc: 'سعة أكبر للأمتعة', base: 10.0, mult: 1.35, perKm: 1.20 },
  ],

  TAXI_STAGES: [
    { text: 'جاري البحث عن أقرب تاكسي...', pct: 22, eta: 'جاري التأكيد' },
    { text: 'تم قبول الطلب — السائق في طريقه إليك', pct: 55, eta: '~4 دق' },
    { text: 'السائق قريب من نقطة الانطلاق', pct: 85, eta: '~1 دق' },
    { text: 'وصل التاكسي! رحلة موفقة', pct: 100, eta: 'وصل الآن' },
  ],

  LOUAGE_REGIONS: ['الكل', 'محلي', 'جنوب', 'جنوب غربي', 'وسط/ساحل', 'شمال'],

  // Verified reference fares from gabeslouages.tn & thetunisiaguide.com
  LOUAGE_ROUTES: [
    { id: 'tunis', dest: 'تونس (عبر ط.س)', region: 'شمال', price: 32.450, duration: '3س30 - 4س', occupied: [1, 3, 5], carsWaiting: 3, note: 'تنطلق بانتظام، يُنصح بالوصول صباحاً.' },
    { id: 'sfax', dest: 'صفاقس', region: 'وسط/ساحل', price: 12.250, duration: '1س30', occupied: [2, 6], carsWaiting: 4, note: 'وصلة سريعة نحو الساحل والشمال.' },
    { id: 'sousse', dest: 'سوسة', region: 'وسط/ساحل', price: 22.300, duration: '2س30', occupied: [1, 2, 4, 7], carsWaiting: 2, note: 'خط مباشر عبر الطريق السيارة.' },
    { id: 'kairouan', dest: 'القيروان', region: 'وسط/ساحل', price: 17.450, duration: '2س30', occupied: [3, 6], carsWaiting: 2, note: 'متوفر يومياً من محطة قابس.' },
    { id: 'djerba', dest: 'جربة (عبر خلف الله)', region: 'جنوب', price: 14.550, duration: '1س15 - 1س30', occupied: [1, 5, 8], carsWaiting: 2, note: 'معبر جرف/خلف الله نحو حومة السوق.' },
    { id: 'medenine', dest: 'مدنين', region: 'جنوب', price: 7.050, duration: '1س', occupied: [2, 4], carsWaiting: 3, note: 'وصلة نحو تطاوين والجنوب الشرقي.' },
    { id: 'tataouine', dest: 'تطاوين', region: 'جنوب', price: 11.300, duration: '1س15', occupied: [1, 2, 3, 5, 6], carsWaiting: 1, note: 'أكثر موثوقية في الفترة الصباحية.' },
    { id: 'zarzis', dest: 'جرجيس', region: 'جنوب', price: 12.700, duration: '1س30', occupied: [4, 7], carsWaiting: 2, note: 'رحلات منتظمة صباحاً ومنتصف النهار.' },
    { id: 'benguerdane', dest: 'بنقردان', region: 'جنوب', price: 13.550, duration: '2س', occupied: [1, 6], carsWaiting: 3, note: 'عبر مدنين والطريق الوطنية.' },
    { id: 'kebili', dest: 'قبلي', region: 'جنوب غربي', price: 10.650, duration: '1س30', occupied: [2, 5, 7], carsWaiting: 2, note: 'خدمة منتظمة نحو نفزاوة.' },
    { id: 'douz', dest: 'دوز', region: 'جنوب غربي', price: 13.350, duration: '2س', occupied: [1, 3, 8], carsWaiting: 1, note: 'عبر قبلي، يُفضّل الصباح.' },
    { id: 'souklahad', dest: 'سوق الأحد', region: 'جنوب غربي', price: 11.900, duration: '1س45', occupied: [4], carsWaiting: 1, note: 'عبر قبلي.' },
    { id: 'gafsa', dest: 'قفصة', region: 'جنوب غربي', price: 13.350, duration: '2س', occupied: [2, 3], carsWaiting: 4, note: 'خط نشيط طوال اليوم تقريباً.' },
    { id: 'tozeur', dest: 'توزر', region: 'جنوب غربي', price: 17.600, duration: '3س', occupied: [1, 2, 4, 6], carsWaiting: 1, note: 'متاح صباحاً عبر قفصة أو قبلي.' },
    { id: 'sidibouzid', dest: 'سيدي بوزيد', region: 'وسط/ساحل', price: 15.100, duration: '2س30', occupied: [5, 7], carsWaiting: 1, note: 'خط مباشر من محطة قابس.' },
    { id: 'kasserine', dest: 'القصرين', region: 'وسط/ساحل', price: 20.650, duration: '3س', occupied: [1, 3, 5], carsWaiting: 1, note: 'تحقق من التوفر بعد الظهر.' },
    { id: 'sbeitla', dest: 'سبيطلة', region: 'وسط/ساحل', price: 18.800, duration: '2س45', occupied: [2, 6], carsWaiting: 1, note: 'عبر الوسط الغربي.' },
    { id: 'hamma', dest: 'الحامة', region: 'محلي', price: 3.000, duration: '30 دق', occupied: [1, 4], carsWaiting: 5, note: 'رحلات سريعة ومتكررة طوال اليوم.' },
    { id: 'matmata', dest: 'مطماطة', region: 'محلي', price: 6.000, duration: '45 دق', occupied: [2, 3, 5], carsWaiting: 1, note: 'النطاق الإرشادي 5–7 دت، صباحاً أفضل.' },
    { id: 'skhira', dest: 'الصخيرة', region: 'وسط/ساحل', price: 4.650, duration: '40 دق', occupied: [7], carsWaiting: 2, note: 'على الطريق الوطنية باتجاه صفاقس.' },
    { id: 'meknassy', dest: 'المكناسي', region: 'وسط/ساحل', price: 10.550, duration: '1س45', occupied: [4, 8], carsWaiting: 1, note: 'خط بين ولايات الجنوب والوسط.' },
  ],
};
```