import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "سياسة الخصوصية | مستكشف القرآن",
  description: "سياسة الخصوصية لتطبيق مستكشف القرآن وموقعه.",
};

const contactEmail = "youssef0khaled34@gmail.com";

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-amber-100 bg-white p-6 shadow-sm sm:p-10">
        <section lang="ar" dir="rtl" className="space-y-5 leading-8 text-slate-700">
          <p className="text-sm font-bold text-amber-800">آخر تحديث: 20 ديسمبر 2026</p>
          <h1 className="text-3xl font-black text-amber-950">سياسة الخصوصية</h1>
          <p>
            يوفّر مستكشف القرآن القرآن الكريم ومحتواه ومواقيت الصلاة والقبلة. لا
            يتطلب التطبيق إنشاء حساب، ولا نستخدم إعلانات أو أدوات تحليل سلوكي.
          </p>

          <h2 className="pt-3 text-xl font-black text-amber-950">المعلومات المحفوظة على جهازك</h2>
          <p>
            قد يحفظ المتصفح تفضيلات اللغة والعرض، والقارئ المختار، والعلامات
            المرجعية ومجموعاتها وملاحظاتها الخاصة، والمفضلة وتقدّم القراءة وخطة
            القراءة اليومية وموضع تشغيل الصوت وأهداف الخير وسجل الصيام وهدف رمضان. تُحفظ هذه البيانات على جهازك ولا
            تتم مزامنتها مع خادم. وقد يُحفظ الموقع الذي اخترته لحساب الصلاة
            والقبلة والمكتبة التي نزّلتها دون اتصال. تظل تذكيرات القراءة محلية
            وتعمل عندما يكون التطبيق مفتوحًا؛ ولا نرسلها إلى خادم. يمكن حذف هذه
            البيانات من إعدادات المتصفح أو من عناصر التحكم داخل التطبيق.
          </p>

          <h2 className="pt-3 text-xl font-black text-amber-950">الموقع الجغرافي</h2>
          <p>
            لا نطلب موقعك إلا عندما تستخدم ميزة تحتاج إليه وبعد موافقتك في
            المتصفح. يُستخدم لحساب اتجاه القبلة ومواقيت الصلاة. قد تُرسل إحداثيات
            الموقع إلى خدمة AlAdhan لحساب المواقيت. وإذا فعّلت إشعارات الصلاة،
            تُرسل إحداثيات مقربة إلى ثلاث منازل عشرية إلى خادم التطبيق لجدولة
            التنبيهات.
          </p>

          <h2 className="pt-3 text-xl font-black text-amber-950">إشعارات الصلاة</h2>
          <p>
            عند تفعيل الإشعارات بموافقتك، يستقبل خادمنا اشتراك الإشعارات الخاص
            بالمتصفح، ومفاتيح توصيلها، والإحداثيات المقربة، وإعدادات جدول الصلاة
            واللغة. تُحفظ هذه البيانات في Upstash لمعالجة التنبيهات وتبقى حتى
            توقف الإشعارات. اختر «إيقاف الإشعارات» من صفحة مواقيت الصلاة لحذف
            الاشتراك والجدول المرتبط به. كما يمكنك سحب إذن الموقع أو الإشعارات من
            إعدادات المتصفح أو الجهاز.
          </p>
          <h2 className="pt-3 text-xl font-black text-amber-950">تذكيرات الأذكار</h2>
          <p>إذا فعّلت تذكيرات الأذكار، نحفظ اشتراك الإشعارات والمنطقة الزمنية واللغة في Upstash لجدولة تذكيري السابعة صباحًا والسادسة مساءً. لا تتطلب هذه التذكيرات موقعك. أوقف التذكيرات من صفحة الأذكار لحذف بيانات جدولها.</p>

          <h2 className="pt-3 text-xl font-black text-amber-950">الخدمات الخارجية</h2>
          <p>
            نستعين بخدمات خارجية لاستضافة الموقع وتقديم محتواه وتشغيل الميزات:
            Vercel للاستضافة، وAlAdhan لمواقيت الصلاة وقائمة أسماء الله عند طلبها، ومصادر محتوى القرآن مثل
            AlQuran Cloud وQuran.com وQuran Foundation وQuranpedia عند استخدامها،
            ومصادر الأحاديث مثل Hadith API وHadeethEnc، وUpstash وQStash لجدولة
            الإشعارات، ومزوّد الإشعارات الذي يستخدمه متصفحك لتوصيلها. وقد تفتح
            روابط قصص القرآن نتائج YouTube. تخضع معالجة البيانات لدى هذه الخدمات
            لسياساتها الخاصة. عند البحث، يُرسل نص البحث إلى مصدر المحتوى المناسب
            لاسترجاع النتائج.
          </p>
          <p>
            عند عرض صفحة المصحف باللغة العربية، يطلب التطبيق المعاني القرآنية
            المعجمية للكلمات الغريبة من Quranpedia بحسب أرقام السور والآيات
            المعروضة. وعند اختيار كلمة، يطلب ترجمتها الإنجليزية من Quran
            Foundation. لا نرسل تفضيلات القراءة أو العلامات المرجعية أو
            ملاحظاتك إلى هذين المصدرين.
          </p>
          <p>
            لا نبيع بياناتك. قد تعالج خدمات الاستضافة ومزوّدو الشبكة بيانات
            الاتصال المعتادة، مثل عنوان IP، لتقديم الخدمة وحمايتها.
          </p>

          <h2 className="pt-3 text-xl font-black text-amber-950">الأطفال والتغييرات والتواصل</h2>
          <p>
            لا ننشئ ملفات شخصية للمستخدمين ولا نجمع بيانات الأطفال عمدًا. قد
            نحدّث هذه السياسة عند تغيير طريقة عمل التطبيق، وسننشر النسخة الجديدة
            في هذه الصفحة. للاستفسارات المتعلقة بالخصوصية، راسلنا على{" "}
            <a className="font-bold text-amber-800 underline" href={`mailto:${contactEmail}`}>
              {contactEmail}
            </a>
            .
          </p>
        </section>

        <hr className="my-10 border-amber-100" />

        <section lang="en" dir="ltr" className="space-y-5 leading-8 text-slate-700">
          <p className="text-sm font-bold text-amber-800">Last updated: December 20, 2026</p>
          <h2 className="text-3xl font-black text-amber-950">Privacy Policy</h2>
          <p>
            Mostakshef AlQuran provides Quran text and related content, prayer
            times, and a Qibla finder. The app does not require an account and
            does not use advertising or behavioral analytics.
          </p>

          <h3 className="pt-3 text-xl font-black text-amber-950">Information stored on your device</h3>
          <p>
            Your browser may store language and display preferences, selected
            reciter, bookmarks and their collections and private notes, favorites,
            reading progress and plan, audio position, good-deed goals, Ramadan fasting marks and its reading goal. This information stays
            on your device and is not synced to a server. Your selected location
            for prayer-time and Qibla features and any offline library you
            download may also be stored there. Reading reminders stay local and
            run while the app is open; they are not sent to our server. You can
            clear this information in your browser settings or with the app&apos;s
            controls.
          </p>

          <h3 className="pt-3 text-xl font-black text-amber-950">Location</h3>
          <p>
            We request your location only when you use a feature that needs it
            and after you grant browser permission. It is used to calculate the
            Qibla direction and prayer times. Your coordinates may be sent to
            AlAdhan to calculate prayer times. If you enable prayer alerts,
            coordinates rounded to three decimal places are sent to our server
            to schedule them.
          </p>

          <h3 className="pt-3 text-xl font-black text-amber-950">Prayer notifications</h3>
          <p>
            If you enable notifications, our server receives your browser
            notification subscription and delivery keys, rounded coordinates,
            prayer schedule settings, and language. Upstash stores this data to
            process alerts until you disable notifications. Use “Disable
            notifications” on the Prayer Times page to delete the subscription
            and its associated schedule. You can also revoke location or
            notification permission in your browser or device settings.
          </p>
          <h3 className="pt-3 text-xl font-black text-amber-950">Adhkar reminders</h3>
          <p>If you enable adhkar reminders, your push subscription, time zone and language are stored in Upstash to schedule the 7:00 AM and 6:00 PM reminders. These reminders do not require your location. Disable them on the Adhkar page to delete their schedule and associated data.</p>

          <h3 className="pt-3 text-xl font-black text-amber-950">Third-party services</h3>
          <p>
            We use third parties to host the site, provide content, and operate
            features: Vercel for hosting;             AlAdhan for prayer times and the names of Allah list when requested; Quran
            content sources such as AlQuran Cloud, Quran.com, Quran Foundation,
            and Quranpedia when used; Hadith API and HadeethEnc for hadith
            content; Upstash and QStash for notification scheduling; and the push
            provider used by your browser to deliver notifications. Quran-story
            links may open YouTube search results. When you search, your query
            is sent to the relevant content provider to retrieve results. These
            providers handle data under their own policies.
          </p>
          <p>
            When an Arabic Quran page is displayed, the app requests curated
            Ghareeb al-Quran meanings from Quranpedia for the displayed surah
            and verse numbers. When you select a word, its English gloss is
            requested from Quran Foundation. Reading preferences, bookmarks,
            and private notes are not sent to either source.
          </p>
          <p>
            We do not sell your data. Hosting providers and network services may
            process ordinary connection information, such as IP addresses, to
            deliver and protect the service.
          </p>

          <h3 className="pt-3 text-xl font-black text-amber-950">Children, changes, and contact</h3>
          <p>
            We do not create user profiles or knowingly collect children’s
            personal information. If the app’s data practices change, the
            revised policy will be posted on this page. For privacy questions,
            contact{" "}
            <a className="font-bold text-amber-800 underline" href={`mailto:${contactEmail}`}>
              {contactEmail}
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
