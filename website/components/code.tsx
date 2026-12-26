import CopyButton from './copy-button';

interface CodeProps {
  /** File the code belongs in. */
  file?: string;
  children: string;
}

export default function Code({ file, children }: CodeProps) {
  return (
    <figure className="code">
      {file && <figcaption>{file}</figcaption>}
      <pre>
        <code>{children}</code>
      </pre>
      <CopyButton text={children} />
    </figure>
  );
}
