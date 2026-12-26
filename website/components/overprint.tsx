interface OverprintProps {
  children: string;
}

/** Text printed with both inks. The second plate is decoration, so only the first one is read aloud. */
export default function Overprint({ children }: OverprintProps) {
  return (
    <span className="overprint" data-text={children}>
      {children}
    </span>
  );
}
