import { useState } from "react";
import { folders, questions } from "./folderQuestions";
import type { Folder } from "./folderQuestions";

function FolderQuiz() {
  const [answers, setAnswers] = useState<(Folder | null)[]>(() => questions.map(() => null));
  const correct = questions.filter(({ answer }, index) => answers[index] === answer).length;

  function choose(index: number, folder: Folder) {
    setAnswers((current) => current.with(index, folder));
  }

  return (
    <>
      {questions.map(({ file, purpose, answer, reason }, index) => {
        const chosen = answers[index];
        return (
          <fieldset key={file} style={{ margin: "10px 0" }}>
            <legend>
              <strong>{file}</strong>: {purpose}
            </legend>
            {folders.map((folder) => (
              <button
                key={folder}
                aria-pressed={chosen === folder}
                onClick={() => choose(index, folder)}
              >
                {folder}
              </button>
            ))}
            {chosen && (
              <p>{chosen === answer ? `✅ ${reason}` : "❌ Try again. What does it know?"}</p>
            )}
          </fieldset>
        );
      })}
      <p role="status">
        {correct} of {questions.length} correct
      </p>
    </>
  );
}

export default FolderQuiz;
