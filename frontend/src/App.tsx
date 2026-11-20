
import './App.css'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card'

function App() {


  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>My Card</CardTitle>
          <CardDescription>This is a simple card</CardDescription>
        </CardHeader>
        <CardContent>
          <p>This is the content of the card.</p>
        </CardContent>
      </Card>
    </>
  )
}

export default App
