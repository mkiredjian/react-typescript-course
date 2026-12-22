type WelcomeProps = {
  userName: string | null;
};

function Welcome({ userName }: WelcomeProps) {
  if (userName === null) {
    return <p>Please log in.</p>;
  }

  return <p>Welcome back, {userName}!</p>;
}

export default Welcome;
