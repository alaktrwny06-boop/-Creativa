# 2027 | سنة أحقق فيها أحلامي

مخطط سنوي رقمي (Digital Life Planner) باللغة العربية، يأخذ المستخدم في رحلة من تسع محطات:
البداية ← وداع 2026 ← رؤيتي ← أهدافي ← لوحة الأحلام ← خطة السنة ← عاداتي ← رسالتي ← ملخص الخطة.

## التشغيل

```bash
cd planner-2027
npm install
npm run dev      # للتطوير على http://localhost:5173
npm run build    # نسخة الإنتاج في مجلد dist
```

مجلد `dist` موقع ثابت (Static)، تقدر ترفعه على Netlify أو Vercel أو GitHub Pages أو أي استضافة بدون إعدادات إضافية.

## التقنيات

- React 18 + TypeScript + Vite
- Tailwind CSS (ألوان الهوية معرّفة في `tailwind.config.js`)
- Zustand مع حفظ تلقائي في LocalStorage
- الصور في IndexedDB بعد ضغطها (LocalStorage لا يتسع لأكثر من بضع صور)
- framer-motion للانتقالات، وتحترم إعداد «تقليل الحركة»
- dnd-kit لترتيب لوحة الأحلام بالسحب (فأرة، لمس، لوحة مفاتيح)
- html-to-image + jsPDF لتصدير PDF يحافظ على تشكيل الحروف العربية
- الخطوط IBM Plex Sans Arabic و Alexandria مضمّنة محليًا (لا تعتمد على Google Fonts)

## هيكل المشروع

```
src/
  lib/content.ts     كل نصوص الأسئلة والتصنيفات والأرباع (عدّل المحتوى من هنا)
  lib/types.ts       نماذج البيانات
  store/planner.ts   الحالة والحفظ وحساب نسبة الاكتمال
  steps/             صفحة لكل محطة
  components/        عناصر الواجهة المشتركة
```

## تطبيق iOS

المشروع مجهّز للنشر على App Store عبر Capacitor. الخطوات كاملة في [IOS-PUBLISH.md](IOS-PUBLISH.md).
