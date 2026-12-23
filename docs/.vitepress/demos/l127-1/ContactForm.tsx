import { useState } from "react";
import { useForm } from "react-hook-form";

type ContactValues = {
  name: string;
  email: string;
  message: string;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function ContactForm() {
  const [sent, setSent] = useState<ContactValues | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    defaultValues: { name: "", email: "", message: "" },
  });

  async function onSubmit(values: ContactValues) {
    await wait(800); // here you would send the values to a server
    setSent(values);
    reset();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <label>
        Name <input {...register("name", { required: "Please enter your name" })} />
      </label>
      <p className="error">{errors.name?.message}</p>

      <label>
        Email{" "}
        <input
          type="email"
          {...register("email", {
            required: "Please enter your email",
            pattern: { value: /^\S+@\S+\.\S+$/, message: "This is not an email address" },
          })}
        />
      </label>
      <p className="error">{errors.email?.message}</p>

      <label>
        Message{" "}
        <textarea
          {...register("message", {
            required: "Please write a message",
            minLength: { value: 10, message: "Please write at least 10 characters" },
          })}
        />
      </label>
      <p className="error">{errors.message?.message}</p>

      <button disabled={isSubmitting}>{isSubmitting ? "Sending..." : "Send"}</button>
      {sent && <p role="status">Thank you, {sent.name}! We will write to {sent.email}.</p>}
    </form>
  );
}

export default ContactForm;
