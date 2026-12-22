import { Link } from '@tanstack/react-router';
import type { UserDto } from '@shared/schemas';
import { UserAvatar } from '@/components/UserAvatar';

type Props = {
  user: UserDto;
};

export function HeaderUserLink({ user }: Props) {
  return (
    <Link
      to="/settings"
      className="flex items-center gap-2 rounded-full p-0.5 transition-opacity hover:opacity-85"
      title={`${user.name} (${user.email})`}
      data-testid="header-user-link"
    >
      <UserAvatar user={user} className="h-8 w-8" />
    </Link>
  );
}
