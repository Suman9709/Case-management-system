import { useState } from "react";
import { InputField } from "./InputField"


const AddCaseForms = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  return (
    <div>
      <InputField
        label="Username"
        id="username"
        type="text"
        placeholder="Enter your username"
        value={username}
        onChange={(e) => setUsername(e.target.value)} />
      <InputField
        label="Password"
        id="password"
        type="password"
        placeholder="Enter your password"
        value={password}
        onChange={(e) => setPassword(e.target.value)} />
    </div>
  )
}

export default AddCaseForms
