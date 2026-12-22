import { useEffect, useState } from "react";

function TabTitle() {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const oldTitle = document.title;
    document.title = unread > 0 ? `(${unread}) Messages` : "Messages";

    return () => {
      document.title = oldTitle;
    };
  }, [unread]);

  return (
    <div>
      <button onClick={() => setUnread(unread + 1)}>New message</button>
      <button onClick={() => setUnread(0)}>Read all</button>
      <p>Look at the title of this browser tab.</p>
    </div>
  );
}

export default TabTitle;
