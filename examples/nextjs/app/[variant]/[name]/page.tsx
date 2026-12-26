import { Suspense, type ReactNode } from 'react';
import { StoreNoise } from '../../noise';
import { Case } from '../../cases';

export const dynamic = 'force-dynamic';

async function Slow({ children }: { children: ReactNode }) {
  await new Promise((resolve) => setTimeout(resolve, 150));
  return children;
}

/** `shell`: the mismatch makes React render the whole page again. `stream`: only one Suspense boundary. `-noise` puts a correct component with different browser output first. */
export default async function Page({
  params,
}: {
  params: Promise<{ variant: string; name: string }>;
}) {
  const { variant, name } = await params;
  const content = (
    <>
      {variant.endsWith('-noise') && <StoreNoise />}
      <Case name={name} />
    </>
  );
  return (
    <main>
      {variant.startsWith('stream') ? (
        <Suspense fallback={<p>Loading</p>}>
          <Slow>{content}</Slow>
        </Suspense>
      ) : (
        content
      )}
    </main>
  );
}
