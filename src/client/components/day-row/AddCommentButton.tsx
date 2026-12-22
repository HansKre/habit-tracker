import { MessageSquarePlus } from 'lucide-react';

type Props = {
  habitName: string;
  date: string;
  onClick: () => void;
};

export function AddCommentButton({ habitName, date, onClick }: Props) {
  return (
    <button
      type="button"
      title="Kommentar hinzufügen"
      aria-label={`Kommentar für ${habitName} am ${date} hinzufügen`}
      onClick={onClick}
      data-testid="add-comment-button"
      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground/75 transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <MessageSquarePlus className="h-3.5 w-3.5" />
    </button>
  );
}
