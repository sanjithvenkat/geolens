import React, {useState} from 'react';


function MyComponent(){
    const [name, setName] = useState("Guest");
    const [age, setAge] = useState(0);

    const updateName = () => {
        setName("Spongebob");
    }

    const incAge = () => {
        setAge(age + 1)
    }

    const decAge = () => {
        setAge(age - 1)
    }
    return(
        <div>   
            <p>Name : {name}</p>
            <button onClick={updateName}>Set Name </button>

            <p>Age : {age}</p>
            <button onClick={incAge}>Increase age</button>
            <button onClick={decAge}>Decrease age</button>
        </div>
    )
}

export default MyComponent


// import { useState, useEffect, useRef, useCallback } from "react";
// import MyComponent from "./MyComponent";

// function App() {
//   return(<>
//   <MyComponent />

//   </>);
// }
// export default App