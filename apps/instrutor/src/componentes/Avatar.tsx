import { corAvatar, iniciais } from '../util';

export function Avatar({ id, nome }: { id: string; nome: string }) {
  return (
    <span className="ap-avatar" style={{ background: corAvatar(id) }} aria-hidden="true">
      {iniciais(nome)}
    </span>
  );
}
