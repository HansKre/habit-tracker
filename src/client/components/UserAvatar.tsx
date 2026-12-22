import type { UserDto } from '@shared/schemas';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getInitials } from '@/lib/user';

type Props = {
  user: Pick<UserDto, 'name' | 'avatarUrl'>;
  className?: string;
  fallbackClassName?: string;
};

export function UserAvatar({ user, className, fallbackClassName }: Props) {
  return (
    <Avatar className={className} data-testid="user-avatar">
      {user.avatarUrl ? (
        <AvatarImage src={user.avatarUrl} alt={user.name} referrerPolicy="no-referrer" />
      ) : null}
      <AvatarFallback className={fallbackClassName}>
        {getInitials(user.name) || 'HT'}
      </AvatarFallback>
    </Avatar>
  );
}
