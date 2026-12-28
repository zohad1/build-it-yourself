/** Text with `code` and **strong** words. */
export default function Rich({ text }: { text: string }) {
  let at = 0;
  return (
    <p style={{ whiteSpace: 'pre-line' }}>
      {text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((piece) => {
        const key = at;
        at += piece.length;
        if (piece.startsWith('`')) return <code key={key}>{piece.slice(1, -1)}</code>;
        if (piece.startsWith('**')) return <strong key={key}>{piece.slice(2, -2)}</strong>;
        return piece;
      })}
    </p>
  );
}
