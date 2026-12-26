import type { Metadata } from 'next';
import { demos } from '../../../lib/demos';
import FerryPage from './ferry-page';
import './demo.css';

export const dynamicParams = false;
export const metadata: Metadata = {
  title: 'Example',
  robots: { index: false },
};

export const generateStaticParams = () => demos.map(({ name }) => ({ name }));

export default async function DemoPage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;
  return <FerryPage demo={name} />;
}
