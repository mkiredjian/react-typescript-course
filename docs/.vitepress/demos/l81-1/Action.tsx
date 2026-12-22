type LinkAction = { label: string; href: string; onClick?: never };
type ButtonAction = { label: string; onClick: () => void; href?: never };

type ActionProps = LinkAction | ButtonAction;

function Action(props: ActionProps) {
  if (props.href !== undefined) {
    return <a href={props.href}>{props.label}</a>;
  }
  return <button onClick={props.onClick}>{props.label}</button>;
}

export default Action;
