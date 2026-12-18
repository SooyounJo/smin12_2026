import Head from 'next/head';
import Portfolio from '@/components/Portfolio';
import { SITE } from '@/data/site';

export default function Home() {
  return (
    <>
      <Head>
        <title>{SITE.title}</title>
        <meta name="viewport" content="width=device-width,initial-scale=1" />
      </Head>
      <Portfolio />
    </>
  );
}
