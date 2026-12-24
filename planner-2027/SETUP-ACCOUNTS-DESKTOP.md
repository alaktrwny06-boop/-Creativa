# ربط قاعدة البيانات والدخول بحساب Google

**رابط التطبيق:** https://alaktrwny06-boop.github.io/-Creativa/bad-healthy-life/

التطبيق جاهز برمجيًا، لكنه يعمل الآن في **وضع تجريبي** (البيانات على الجهاز فقط). بعد الخطوات التالية يصير جاهزًا للعملاء: حسابات حقيقية بالإيميل أو Google، وبيانات محفوظة في السحابة لا تنحذف.

المدة: نحو 30 دقيقة، كلها من المتصفح. لا ترسلي أي مفتاح في المحادثة: كل المفاتيح تُوضع في إعدادات Supabase وGitHub مباشرة.

---

## الجزء 1: قاعدة البيانات (Supabase)

### 1. أنشئي المشروع
1. ادخلي [supabase.com](https://supabase.com) ← **Start your project** ← سجّلي بحساب GitHub.
2. **New project**:
   - **Name:** `bad-2027`
   - **Database Password:** اضغطي Generate واحفظيها عندك (لن تحتاجيها في التطبيق).
   - **Region:** اختاري أقرب منطقة للسعودية من القائمة.
3. **Create new project**، وانتظري دقيقتين حتى يجهز.

### 2. أنشئي الجداول
1. من القائمة الجانبية: **SQL Editor** ← **New query**.
2. افتحي الملف `planner-2027/supabase/schema.sql`، وانسخي محتواه كاملًا والصقيه.
3. **Run**. يجب أن تظهر رسالة `Success`.

هذا الملف ينشئ جدولًا يحفظ بيانات كل مستخدم، ويمنع أي مستخدم من رؤية بيانات غيره، وينشئ مكان حفظ صور لوحة الأحلام، ويضيف ميزة «حذف حسابي» التي تشترطها Apple.

### 3. انسخي مفتاحي الربط
**Project Settings** ← **API** (أو **Data API** و**API Keys**)، وانسخي:
- **Project URL**، ويبدأ بـ `https://` وينتهي بـ `.supabase.co`
- **anon public key** (قد يظهر باسم **Publishable key**)

> هذان المفتاحان مصممان ليكونا داخل التطبيق، ولا خطر من ظهورهما، لأن قواعد الحماية في قاعدة البيانات هي التي تعزل حسابات المستخدمين. أما المفتاح المسمّى **service_role** أو **secret**، فلا تضعيه في أي مكان.

### 4. رسائل التفعيل بالعربي (اختياري، وأنصح به)
**Authentication** ← **Emails** ← **Templates**:

**Confirm signup**
- Subject: `فعّل حسابك في بدء 2027`
- Body:
```html
<h2>أهلًا بك في بدء 2027</h2>
<p>اضغط الرابط لتفعيل حسابك والبدء في رحلتك:</p>
<p><a href="{{ .ConfirmationURL }}">تفعيل الحساب</a></p>
```

**Reset password**
- Subject: `تعيين كلمة مرور جديدة`
- Body:
```html
<h2>طلب تعيين كلمة مرور</h2>
<p>اضغط الرابط لتعيين كلمة مرور جديدة لحسابك:</p>
<p><a href="{{ .ConfirmationURL }}">تعيين كلمة المرور</a></p>
<p>إن لم تطلب ذلك، تجاهل هذه الرسالة.</p>
```

> خدمة الإيميل المجانية في Supabase محدودة بعدد قليل من الرسائل في الساعة، وتكفي للتجربة. قبل الإطلاق للعامة، اربطي خدمة إرسال مثل Resend من: **Authentication** ← **Emails** ← **SMTP Settings**.

---

## الجزء 2: ضعي المفتاحين في GitHub (يُبنى التطبيق تلقائيًا)

1. افتحي المستودع على GitHub ← **Settings** ← **Secrets and variables** ← **Actions** ← تبويب **Variables** ← **New repository variable**.
2. أضيفي متغيرين:

   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | الـ Project URL |
   | `VITE_SUPABASE_ANON_KEY` | الـ anon / publishable key |

3. ارجعي إلى **Actions** ← **Publish planner web app** ← **Run workflow** (أو أخبريني وأعيد تشغيله). بعد دقيقتين يتحدّث الرابط، وتختفي رسالة «نسخة تجريبية» من شاشة الدخول.

### اربطي الرابط بـ Supabase
في Supabase ← **Authentication** ← **URL Configuration**:
- **Site URL:** `https://alaktrwny06-boop.github.io/-Creativa/bad-healthy-life/`
- **Redirect URLs:** أضيفي الرابط نفسه، و`capacitor://localhost` (لتطبيق الآيفون لاحقًا).

بدون هذه الخطوة لن تعمل روابط التفعيل واستعادة كلمة المرور والدخول بـ Google.

---

## الجزء 2.5: الدخول بحساب Google

### أ. من Google Cloud
1. ادخلي [console.cloud.google.com](https://console.cloud.google.com) بحسابك ← أنشئي مشروعًا جديدًا باسم `bad-2027`.
2. **APIs & Services** ← **OAuth consent screen** (أو **Google Auth Platform**):
   - **App name:** بدء 2027
   - **User support email:** بريدك
   - **Audience:** External
   - **Contact email:** بريدك ← **Create**.
   - في **Branding** أضيفي شعار التطبيق ورابط سياسة الخصوصية.
   - في **Audience** اضغطي **Publish app** حتى يقدر أي أحد يسجّل (وإلا يقتصر على حسابات التجربة).
3. **Clients** (أو **Credentials** ← **Create credentials** ← **OAuth client ID**):
   - **Application type:** Web application
   - **Name:** BAD web
   - **Authorized JavaScript origins:** `https://alaktrwny06-boop.github.io`
   - **Authorized redirect URIs:** الرابط الذي تعطيك إياه Supabase في الخطوة التالية (شكله `https://xxxx.supabase.co/auth/v1/callback`).
4. **Create**، وانسخي **Client ID** و**Client secret**.

### ب. في Supabase
**Authentication** ← **Sign In / Providers** ← **Google** ← فعّليه، والصقي Client ID وClient secret ← **Save**. انسخي **Callback URL** من نفس الصفحة وضعيه في الخطوة 3 أعلاه إن لم تفعلي.

> الـ Client secret سري: يوضع في Supabase فقط، لا في التطبيق ولا في المحادثة.

---

## الجزء 3: تثبيته على سطح المكتب (ويندوز)

**Google Chrome:** افتحي الرابط ← أيقونة التثبيت في شريط العنوان (شاشة صغيرة عليها سهم) ← **Install**.
أو: القائمة ⋮ ← **Cast, save, and share** ← **Install page as app**.

**Microsoft Edge:** افتحي الرابط ← القائمة … ← **Apps** ← **Install this site as an app**.

يظهر التطبيق بعدها بأيقونة بدء في قائمة Start وعلى سطح المكتب، ويفتح في نافذة مستقلة مثل أي برنامج. اضغطي عليه بالزر الأيمن في شريط المهام ← **Pin to taskbar**.

يتحدّث تلقائيًا كلما نشرنا تعديلًا، ويفتح حتى بدون إنترنت، ويحفظ تغييراتك فور عودة الاتصال.

---

## بعد الربط: تأكدي أن كل شيء يعمل
1. افتحي الرابط ← **أنشئ حسابًا** بإيميلك.
2. فعّلي الحساب من الرسالة، ثم سجّلي الدخول.
3. أضيفي مهمة، وعلّمي صلاة، واكتبي في الفضفضة.
4. افتحي الرابط من جوالك وسجّلي الدخول بالحساب نفسه. يجب أن تجدي كل شيء كما تركتِه.
5. جرّبي «الدخول بحساب Google» من جهاز آخر.
6. في **حسابي** يجب أن تظهر «محفوظة في حسابك» بدل «نسخة تجريبية».
