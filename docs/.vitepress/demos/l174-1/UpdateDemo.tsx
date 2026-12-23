import { useState } from "react";
import UpdateNotice from "./UpdateNotice";
import { hasNewVersion } from "./checkVersion";

function UpdateDemo() {
  const [own, setOwn] = useState("a1b2c3d");
  const [server, setServer] = useState("a1b2c3d");

  return (
    <>
      <p>
        Version of this page: <code>{own}</code>
        <br />
        Version on the server: <code>{server}</code>
      </p>
      <button onClick={() => setServer(Math.random().toString(16).slice(2, 9))}>
        Publish a new version
      </button>
      <UpdateNotice
        key={own}
        check={() => hasNewVersion(own, async () => Response.json({ version: server }))}
        onReload={() => setOwn(server)}
        intervalMs={2000}
      />
    </>
  );
}

export default UpdateDemo;
