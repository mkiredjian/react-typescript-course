import { useState } from "react";

type Profile = {
  name: string;
  email: string;
  address: { city: string; country: string };
};

const initialProfile: Profile = {
  name: "Anna",
  email: "anna@example.com",
  address: { city: "Yerevan", country: "Armenia" },
};

function ProfileEditor() {
  const [profile, setProfile] = useState(initialProfile);

  return (
    <div className="card">
      <p>
        <label>
          Name{" "}
          <input
            value={profile.name}
            onChange={(event) => setProfile({ ...profile, name: event.target.value })}
          />
        </label>
      </p>
      <p>
        <label>
          City{" "}
          <input
            value={profile.address.city}
            onChange={(event) =>
              setProfile({
                ...profile,
                address: { ...profile.address, city: event.target.value },
              })
            }
          />
        </label>
      </p>
      <p>
        {profile.name} lives in {profile.address.city}, {profile.address.country}.
      </p>
    </div>
  );
}

export default ProfileEditor;
