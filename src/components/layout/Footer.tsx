import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';
import { SITE } from '../../config/site';

/** Sayt pastki qismi: aloqa va sahifalar. */
export function Footer() {
  return (
    <footer className="mt-20 border-t border-border bg-surface">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-12 sm:grid-cols-2 md:grid-cols-[1.6fr_1fr_1fr] md:px-6">
        <div>
          <Heading level={2}>{SITE.name}</Heading>
          <Text as="p" color="secondary" display="block">
            <span className="mt-2 block max-w-sm">{SITE.tagline}. {SITE.description}</span>
          </Text>
        </div>
        <div>
          <Heading level={3}>Aloqa</Heading>
          <ul className="mt-3 space-y-1.5">
            <li><Link href={`tel:${SITE.phone.replace(/[^\d+]/g, '')}`}>{SITE.phone}</Link></li>
            <li><Text color="secondary">{SITE.address}</Text></li>
            <li><Text color="secondary">{SITE.hours}</Text></li>
          </ul>
        </div>
        <div>
          <Heading level={3}>Sahifalar</Heading>
          <ul className="mt-3 space-y-1.5">
            <li><Link href="#ariza">Kursga yozilish</Link></li>
            <li><Link href="#kabinet">Shaxsiy kabinet</Link></li>
            <li><Link href="#admin">Xodimlar uchun kirish</Link></li>
          </ul>
        </div>
      </div>
      <Divider />
      <p className="px-4 py-5 text-center">
        <Text type="supporting" color="secondary">Saytdagi kurslar, ismlar va raqamlar namuna sifatida berilgan.</Text>
      </p>
    </footer>
  );
}
