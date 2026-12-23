import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import TextField from "./TextField";
import type { Application } from "./application";

export function PersonStep() {
  const {
    register,
    formState: { errors },
  } = useFormContext<Application>();

  return (
    <>
      <TextField
        label="Full name"
        autoComplete="name"
        error={errors.person?.name?.message}
        {...register("person.name")}
      />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.person?.email?.message}
        {...register("person.email")}
      />
    </>
  );
}

export function JobsStep() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<Application>();
  const { fields, append, remove } = useFieldArray({ control, name: "jobs" });

  return (
    <>
      {fields.length === 0 && <p>No jobs yet? That is fine. You can continue.</p>}
      {fields.map((field, index) => (
        <div key={field.id} className="card">
          <TextField
            label={`Company ${index + 1}`}
            error={errors.jobs?.[index]?.company?.message}
            {...register(`jobs.${index}.company`)}
          />
          <TextField
            label={`Years in company ${index + 1}`}
            type="number"
            error={errors.jobs?.[index]?.years?.message}
            {...register(`jobs.${index}.years`, { valueAsNumber: true })}
          />
          <button type="button" onClick={() => remove(index)}>
            Remove company {index + 1}
          </button>
        </div>
      ))}
      <button
        type="button"
        disabled={fields.length >= 5}
        onClick={() => append({ company: "", years: 1 })}
      >
        Add a job
      </button>
    </>
  );
}

export function MotivationStep() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<Application>();
  const length = useWatch({ control, name: "motivation" }).trim().length;

  return (
    <>
      <label>
        Why do you want to work with us?
        <br />
        <textarea
          rows={5}
          cols={36}
          aria-describedby="motivation-info"
          {...register("motivation")}
        />
      </label>
      <p className="hint" id="motivation-info">
        {length < 20 ? `${20 - length} more characters` : "Perfect"}
      </p>
      <p className="error">{errors.motivation?.message}</p>
    </>
  );
}

export function SummaryStep({ onEdit }: { onEdit: (step: number) => void }) {
  const { person, jobs, motivation } = useFormContext<Application>().getValues();

  return (
    <dl>
      <dt>
        <strong>About you</strong>{" "}
        <button type="button" aria-label="Edit about you" onClick={() => onEdit(0)}>
          Edit
        </button>
      </dt>
      <dd>
        {person.name}, {person.email}
      </dd>
      <dt>
        <strong>Experience</strong>{" "}
        <button type="button" aria-label="Edit experience" onClick={() => onEdit(1)}>
          Edit
        </button>
      </dt>
      <dd>
        {jobs.length === 0
          ? "None"
          : jobs.map((job) => `${job.company} (${job.years} years)`).join(", ")}
      </dd>
      <dt>
        <strong>Motivation</strong>{" "}
        <button type="button" aria-label="Edit motivation" onClick={() => onEdit(2)}>
          Edit
        </button>
      </dt>
      <dd>{motivation}</dd>
    </dl>
  );
}
