import { useState } from "react";

type Contact = { id: number; name: string; phone: string };

type ContactListProps = {
  contacts: Contact[];
  selectedId: number | null;
  onSelect: (id: number) => void;
};

function ContactList({ contacts, selectedId, onSelect }: ContactListProps) {
  return (
    <div>
      {contacts.map((contact) => (
        <button
          key={contact.id}
          onClick={() => onSelect(contact.id)}
          aria-pressed={contact.id === selectedId}
        >
          {contact.name}
        </button>
      ))}
    </div>
  );
}

type ContactEditorProps = {
  contact: Contact;
  onSave: (contact: Contact) => void;
};

function ContactEditor({ contact, onSave }: ContactEditorProps) {
  const [phone, setPhone] = useState(contact.phone);

  return (
    <div className="card">
      <h4>{contact.name}</h4>
      <label>
        Phone{" "}
        <input value={phone} onChange={(event) => setPhone(event.target.value)} />
      </label>
      <button onClick={() => onSave({ ...contact, phone })}>Save</button>
      <p>Saved number: {contact.phone}</p>
    </div>
  );
}

function ContactApp() {
  const [contacts, setContacts] = useState<Contact[]>([
    { id: 1, name: "Anna", phone: "111" },
    { id: 2, name: "Ben", phone: "222" },
  ]);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const selected = contacts.find((contact) => contact.id === selectedId);

  function handleSave(updated: Contact) {
    setContacts(
      contacts.map((contact) => (contact.id === updated.id ? updated : contact)),
    );
  }

  return (
    <div>
      <ContactList contacts={contacts} selectedId={selectedId} onSelect={setSelectedId} />
      {selected === undefined ? (
        <p>Choose a contact.</p>
      ) : (
        <ContactEditor key={selected.id} contact={selected} onSave={handleSave} />
      )}
    </div>
  );
}

export default ContactApp;
