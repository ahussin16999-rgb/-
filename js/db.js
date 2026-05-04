// ===== db.js — Shared localStorage Data Layer =====

const DB_KEY = 'sayarat_cars';

const DEFAULT_CARS = [
  { id:1, title:'تويوتا كامري 2024', brand:'تويوتا', type:'new', price:'850,000 ج.م', country:'مصر', city:'القاهرة', year:2024, km:0, fuel:'بنزين', gear:'أوتوماتيك', color:'أبيض', engine:'2.5L', desc:'تويوتا كامري 2024 جديدة بالكامل، فل أوبشن، ضمان الوكيل 3 سنوات.', emoji:'🚗' },
  { id:2, title:'هيونداي توسان 2023', brand:'هيونداي', type:'used', price:'620,000 ج.م', country:'مصر', city:'الإسكندرية', year:2023, km:25000, fuel:'بنزين', gear:'أوتوماتيك', color:'رمادي', engine:'1.6T', desc:'هيونداي توسان 2023 بحالة ممتازة، صيانة دورية منتظمة، بدون حوادث.', emoji:'🚙' },
  { id:3, title:'BMW X5 2022', brand:'BMW', type:'used', price:'3,200,000 ج.م', country:'مصر', city:'القاهرة', year:2022, km:40000, fuel:'بنزين', gear:'أوتوماتيك', color:'أسود', engine:'3.0L', desc:'BMW X5 2022 بحالة ممتازة، فل أوبشن، بانوراما، كاميرا 360.', emoji:'🏎️' },
  { id:4, title:'كيا سبورتاج 2024', brand:'كيا', type:'new', price:'720,000 ج.م', country:'السعودية', city:'الرياض', year:2024, km:0, fuel:'بنزين', gear:'أوتوماتيك', color:'أزرق', engine:'1.6T', desc:'كيا سبورتاج 2024 جديدة، ضمان 5 سنوات، فل أوبشن.', emoji:'🚗' },
  { id:5, title:'مرسيدس C200 2023', brand:'مرسيدس', type:'used', price:'2,100,000 ج.م', country:'الإمارات', city:'دبي', year:2023, km:15000, fuel:'بنزين', gear:'أوتوماتيك', color:'فضي', engine:'2.0L', desc:'مرسيدس C200 2023 بحالة ممتازة، وارد الإمارات، فل أوبشن.', emoji:'🏎️' },
  { id:6, title:'نيسان صني 2024', brand:'نيسان', type:'new', price:'380,000 ج.م', country:'مصر', city:'الجيزة', year:2024, km:0, fuel:'بنزين', gear:'أوتوماتيك', color:'أحمر', engine:'1.5L', desc:'نيسان صني 2024 جديدة من الوكيل، اقتصادية في الوقود.', emoji:'🚗' },
  { id:7, title:'هوندا سيفيك 2023', brand:'هوندا', type:'used', price:'550,000 ج.م', country:'الكويت', city:'الكويت', year:2023, km:30000, fuel:'بنزين', gear:'أوتوماتيك', color:'أبيض', engine:'1.5T', desc:'هوندا سيفيك 2023 بحالة ممتازة، صيانة وكيل، بدون حوادث.', emoji:'🚙' },
  { id:8, title:'شيفروليه كابتيفا 2024', brand:'شيفروليه', type:'new', price:'680,000 ج.م', country:'مصر', city:'المنصورة', year:2024, km:0, fuel:'بنزين', gear:'أوتوماتيك', color:'أسود', engine:'1.5T', desc:'شيفروليه كابتيفا 2024 جديدة، 7 مقاعد، فل أوبشن.', emoji:'🚗' }
];

function _load() {
  const raw = localStorage.getItem(DB_KEY);
  if (!raw) {
    localStorage.setItem(DB_KEY, JSON.stringify(DEFAULT_CARS));
    return DEFAULT_CARS;
  }
  return JSON.parse(raw);
}

function _save(cars) {
  localStorage.setItem(DB_KEY, JSON.stringify(cars));
}

function getCars() {
  return _load();
}

function addCar(car) {
  const cars = _load();
  const maxId = cars.reduce((m, c) => Math.max(m, c.id), 0);
  car.id = maxId + 1;
  cars.push(car);
  _save(cars);
  return car;
}

function removeCarById(id) {
  const cars = _load().filter(c => c.id !== id);
  _save(cars);
}

function updateCarById(id, updates) {
  const cars = _load().map(c => c.id === id ? { ...c, ...updates } : c);
  _save(cars);
}

function clearAllCars() {
  _save([]);
}

// ===== Maintenance Centers Data =====
const MAINTENANCE_CENTERS = [
  // مصر
  { id:1, region:'egypt', name:'مركز صيانة تويوتا مصر', brand:'تويوتا', address:'طريق مصر الإسكندرية الصحراوي، الجيزة', phone:'19900', hours:'8ص - 8م', services:['صيانة دورية','كهرباء','تكييف','إطارات'], rating:4.8, city:'الجيزة', icon:'🔧' },
  { id:2, region:'egypt', name:'مركز هيونداي الرسمي - القاهرة', brand:'هيونداي', address:'مدينة نصر، القاهرة', phone:'19888', hours:'8ص - 9م', services:['صيانة دورية','كمبيوتر','هيكل','كهرباء'], rating:4.6, city:'القاهرة', icon:'🔩' },
  { id:3, region:'egypt', name:'مركز BMW مصر - المعادي', brand:'BMW', address:'طريق المعادي الجديدة، القاهرة', phone:'19700', hours:'9ص - 7م', services:['صيانة تخصصية','برمجة','هيكل','محرك'], rating:4.9, city:'القاهرة', icon:'⚙️' },
  { id:4, region:'egypt', name:'مركز كيا الإسكندرية', brand:'كيا', address:'طريق الكورنيش، الإسكندرية', phone:'03-5551234', hours:'8ص - 8م', services:['صيانة دورية','كهرباء','تكييف'], rating:4.5, city:'الإسكندرية', icon:'🔧' },
  { id:5, region:'egypt', name:'مركز نيسان مصر - المنصورة', brand:'نيسان', address:'شارع الجيش، المنصورة', phone:'050-2345678', hours:'8ص - 6م', services:['صيانة دورية','ناقل حركة','فرامل'], rating:4.4, city:'المنصورة', icon:'🔩' },
  // الخليج
  { id:6, region:'gulf', name:'مركز تويوتا الرياض', brand:'تويوتا', address:'طريق الملك فهد، الرياض', phone:'+966-11-4567890', hours:'8ص - 10م', services:['صيانة شاملة','كمبيوتر','هيكل','محرك'], rating:4.9, city:'الرياض', icon:'🔧' },
  { id:7, region:'gulf', name:'مركز مرسيدس دبي', brand:'مرسيدس', address:'شيخ زايد رود، دبي', phone:'+971-4-3456789', hours:'8ص - 9م', services:['صيانة فاخرة','برمجة','هيكل','محرك'], rating:5.0, city:'دبي', icon:'⚙️' },
  { id:8, region:'gulf', name:'مركز BMW الكويت', brand:'BMW', address:'شارع الخليج، الكويت', phone:'+965-22345678', hours:'9ص - 8م', services:['صيانة تخصصية','كهرباء','محرك'], rating:4.8, city:'الكويت', icon:'⚙️' },
  // المشرق
  { id:9, region:'levant', name:'مركز هوندا عمّان', brand:'هوندا', address:'شارع الملكة رانيا، عمّان', phone:'+962-6-5678901', hours:'8ص - 7م', services:['صيانة دورية','كهرباء','تكييف'], rating:4.6, city:'عمّان', icon:'🔩' },
  { id:10, region:'levant', name:'مركز كيا المغرب - الدار البيضاء', brand:'كيا', address:'بوليفار محمد الخامس، الدار البيضاء', phone:'+212-5-22345678', hours:'9ص - 7م', services:['صيانة دورية','هيكل','فرامل'], rating:4.5, city:'الدار البيضاء', icon:'🔧' },
];

// ===== Spare Parts Data =====
const SPARE_PARTS = [
  { id:1, cat:'engine', name:'فلتر زيت تويوتا أصلي', brand:'تويوتا', partNo:'90915-YZZD4', price:'85 ج.م', origin:'اليابان', condition:'جديد', supplier:'مستودع النيل للقطع', city:'القاهرة', icon:'🔩' },
  { id:2, cat:'engine', name:'حزام توقيت هيونداي', brand:'هيونداي', partNo:'24312-2G000', price:'320 ج.م', origin:'كوريا', condition:'جديد', supplier:'الشركة العربية للقطع', city:'الجيزة', icon:'⚙️' },
  { id:3, cat:'brakes', name:'تيل فرامل أمامي BMW', brand:'BMW', partNo:'34116794300', price:'1,200 ج.م', origin:'ألمانيا', condition:'جديد', supplier:'مستودع أوروبا للقطع', city:'القاهرة', icon:'🛞' },
  { id:4, cat:'electric', name:'بطارية 70 أمبير Varta', brand:'عام', partNo:'VA-570412063', price:'2,800 ج.م', origin:'ألمانيا', condition:'جديد', supplier:'مستودع الكهرباء', city:'الإسكندرية', icon:'🔋' },
  { id:5, cat:'ac', name:'كمبروسر تكييف نيسان صني', brand:'نيسان', partNo:'92600-1HA0A', price:'3,500 ج.م', origin:'اليابان', condition:'جديد', supplier:'مستودع التبريد', city:'القاهرة', icon:'❄️' },
  { id:6, cat:'oil', name:'زيت موتور موبيل 1 - 5W30', brand:'موبيل', partNo:'MOB-5W30-4L', price:'650 ج.م', origin:'أمريكا', condition:'جديد', supplier:'مستودع الزيوت', city:'الجيزة', icon:'🛢️' },
  { id:7, cat:'body', name:'بمبر أمامي كيا سبورتاج 2022', brand:'كيا', partNo:'86511-D9000', price:'4,200 ج.م', origin:'كوريا', condition:'جديد', supplier:'مستودع الهيكل', city:'القاهرة', icon:'🚗' },
  { id:8, cat:'brakes', name:'أقراص فرامل خلفية مرسيدس C200', brand:'مرسيدس', partNo:'0004230912', price:'2,100 ج.م', origin:'ألمانيا', condition:'جديد', supplier:'مستودع أوروبا للقطع', city:'القاهرة', icon:'🛞' },
  { id:9, cat:'electric', name:'دينامو شارج هوندا سيفيك', brand:'هوندا', partNo:'31100-RNA-A01', price:'1,800 ج.م', origin:'اليابان', condition:'مستعمل بحالة ممتازة', supplier:'سوق قطع الغيار', city:'الإسكندرية', icon:'⚡' },
  { id:10, cat:'oil', name:'فلتر هواء تويوتا كامري', brand:'تويوتا', partNo:'17801-0H020', price:'120 ج.م', origin:'اليابان', condition:'جديد', supplier:'مستودع النيل للقطع', city:'القاهرة', icon:'🌬️' },
  { id:11, cat:'engine', name:'بوجيهات NGK لكيا', brand:'NGK', partNo:'NGK-BKR6E-11', price:'280 ج.م', origin:'اليابان', condition:'جديد', supplier:'الشركة العربية للقطع', city:'الجيزة', icon:'⚡' },
  { id:12, cat:'body', name:'زجاج أمامي هيونداي توسان', brand:'هيونداي', partNo:'86110-D3000', price:'3,800 ج.م', origin:'كوريا', condition:'جديد', supplier:'مستودع الزجاج', city:'القاهرة', icon:'🪟' },
];

// ===== Agencies Data =====
const AGENCIES = [
  // مصر
  { id:1, region:'egypt', brand:'تويوتا', agent:'شركة عبد اللطيف جميل مصر', address:'طريق مصر الإسكندرية الصحراوي، الجيزة', phone:'19900', website:'toyota.com.eg', branches:12, city:'القاهرة', icon:'🚗' },
  { id:2, region:'egypt', brand:'هيونداي', agent:'شركة GB Auto', address:'مدينة نصر، القاهرة', phone:'19888', website:'gbauto.com', branches:18, city:'القاهرة', icon:'🚙' },
  { id:3, region:'egypt', brand:'كيا', agent:'شركة GB Auto', address:'مدينة نصر، القاهرة', phone:'19888', website:'gbauto.com', branches:15, city:'القاهرة', icon:'🚗' },
  { id:4, region:'egypt', brand:'BMW', agent:'شركة BAVARIAN AUTO', address:'طريق المعادي، القاهرة', phone:'19700', website:'bmw.com.eg', branches:5, city:'القاهرة', icon:'🏎️' },
  { id:5, region:'egypt', brand:'مرسيدس', agent:'شركة مرسيدس بنز مصر', address:'مدينة نصر، القاهرة', phone:'19600', website:'mercedes-benz.com.eg', branches:7, city:'القاهرة', icon:'🏎️' },
  { id:6, region:'egypt', brand:'نيسان', agent:'شركة عربية للسيارات', address:'شارع الهرم، الجيزة', phone:'19500', website:'nissan.com.eg', branches:10, city:'الجيزة', icon:'🚗' },
  { id:7, region:'egypt', brand:'هوندا', agent:'شركة هوندا مصر', address:'المعادي، القاهرة', phone:'19400', website:'honda.com.eg', branches:8, city:'القاهرة', icon:'🚙' },
  { id:8, region:'egypt', brand:'شيفروليه', agent:'شركة GM مصر', address:'6 أكتوبر، الجيزة', phone:'19300', website:'chevrolet.com.eg', branches:9, city:'الجيزة', icon:'🚗' },
  // الخليج
  { id:9, region:'gulf', brand:'تويوتا', agent:'شركة عبد اللطيف جميل - السعودية', address:'طريق الملك فهد، الرياض', phone:'+966-11-4000000', website:'alj.com', branches:45, city:'الرياض', icon:'🚗' },
  { id:10, region:'gulf', brand:'مرسيدس', agent:'مرسيدس بنز الإمارات', address:'شيخ زايد رود، دبي', phone:'+971-4-2000000', website:'mercedes-benz.ae', branches:12, city:'دبي', icon:'🏎️' },
  { id:11, region:'gulf', brand:'BMW', agent:'شركة الغانم للسيارات - الكويت', address:'شارع الخليج، الكويت', phone:'+965-22000000', website:'bmw-kuwait.com', branches:6, city:'الكويت', icon:'🏎️' },
  { id:12, region:'gulf', brand:'هيونداي', agent:'شركة الجفالي - السعودية', address:'جدة، المملكة العربية السعودية', phone:'+966-12-6000000', website:'hyundai.com.sa', branches:30, city:'جدة', icon:'🚙' },
  { id:13, region:'gulf', brand:'كيا', agent:'شركة الزايد للسيارات - قطر', address:'الدوحة، قطر', phone:'+974-44000000', website:'kia.com.qa', branches:8, city:'الدوحة', icon:'🚗' },
  // المشرق والمغرب
  { id:14, region:'levant', brand:'تويوتا', agent:'شركة الخضراء - الأردن', address:'شارع الملكة رانيا، عمّان', phone:'+962-6-5000000', website:'toyota.jo', branches:10, city:'عمّان', icon:'🚗' },
  { id:15, region:'levant', brand:'هيونداي', agent:'شركة سيماكو - المغرب', address:'الدار البيضاء، المغرب', phone:'+212-5-22000000', website:'hyundai.ma', branches:14, city:'الدار البيضاء', icon:'🚙' },
  { id:16, region:'levant', brand:'كيا', agent:'شركة سوماكا - تونس', address:'تونس العاصمة', phone:'+216-71-000000', website:'kia.com.tn', branches:7, city:'تونس', icon:'🚗' },
];

// ===== Getters =====
function getMaintenanceCenters(region) {
  if (!region || region === 'all') return MAINTENANCE_CENTERS;
  return MAINTENANCE_CENTERS.filter(c => c.region === region);
}
function getSpareParts(cat) {
  if (!cat || cat === 'all') return SPARE_PARTS;
  return SPARE_PARTS.filter(p => p.cat === cat);
}
function getAgencies(region) {
  if (!region || region === 'all') return AGENCIES;
  return AGENCIES.filter(a => a.region === region);
}
