function HelloButton() {
  function handleClick() {
    alert("Hello!");
  }

  return <button onClick={handleClick}>Say hello</button>;
}

export default HelloButton;
