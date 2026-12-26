import type { GetServerSideProps } from 'next';
import { Case } from '../../app/cases';
import { Ticker } from '../../app/noise';

interface PagesRouterPageProps {
  name: string;
}

export const getServerSideProps: GetServerSideProps<
  PagesRouterPageProps
> = async ({ params }) => ({ props: { name: String(params?.name) } });

export default function PagesRouterPage({ name }: PagesRouterPageProps) {
  return (
    <>
      <header>
        <Ticker />
      </header>
      <main>
        <Case name={name} />
      </main>
    </>
  );
}
