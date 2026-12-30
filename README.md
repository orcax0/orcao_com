# ORCAXO Web – Seven Markets

## Structure
- `/` منصة Orcaxo الرئيسية قابلة للتثبيت كتطبيق مستقل.
- `/egypt/`, `/libya/`, `/sudan/`, `/yemen/`, `/iraq/`, `/algeria/`, `/syria/` واجهات الدول، وكل واجهة لها Manifest وService Worker مستقلان ويمكن تثبيتها وحدها.
- `/orcaxo-mark.svg` شعار O الذهبي بصيغة SVG قابلة للتعديل، و`/orcaxo-icon.png` أيقونة التطبيقات.

## API
- Egypt `/api/rates/eg/`
- Libya `/api/rates/ly/`
- Sudan `/api/rates/sd/`
- Yemen `/api/rates/ye/`
- Iraq `/api/rates/iq/`
- Algeria `/api/rates/dz/`
- Syria `/api/rates/sy/`

عناوين API المحلية الحالية لم تُغيّر؛ استبدلها بعنوان HTTPS العام عند النشر. واجهات الدول الجديدة تقرأ مصفوفة `rates` وحقول `asset_code,name,kind,market,price,buy,sell,unit,is_derived`.

## ملاحظات
- صفحات الدول الأربع القديمة احتفظت بمنطقها الأصلي، وأضيف شريط التنقل الموحد وهوية Orcaxo.
- صفحات مصر والجزائر وسوريا أُنشئت بقالب موحد مع العملات والمعادن والكريبتو والحاسبة والبحث وذاكرة آخر جلب ناجح.
- أسعار الكريبتو تأتي من ملف `crypto.js` الموجود، ويجري تحويلها محلياً عند توفر سعر USD من API.
- الكلمات المفتاحية مضافة في metadata ومحتوى الصفحة، من دون إنشاء أسعار أو أرقام سوقية وهمية.
- يلزم اختبار كل endpoint فعلياً بعد تشغيل Backend، واختبار التثبيت عبر HTTPS على الاستضافة.
