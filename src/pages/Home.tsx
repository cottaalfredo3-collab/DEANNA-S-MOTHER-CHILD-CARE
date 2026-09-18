import Layout from '../components/Layout'
import HomeActionButton from '../components/HomeActionButton'
import { CardIcon, HeartHandIcon, MegaphoneIcon } from '../components/icons'
import { useAuth } from '../context/AuthContext'

export default function Home() {
  const { user } = useAuth()

  return (
    <Layout>
      <div className="flex flex-1 flex-col justify-center gap-8 py-4">
        <div className="text-center">
          <p className="font-heading text-lg text-navy-600 sm:text-xl">
            {user ? `Welcome back${user.displayName ? `, ${user.displayName}` : ''}` : 'Faith · Fellowship · Family'}
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <HomeActionButton
            to="/subscription"
            title="Subscription"
            description="Manage and renew your annual membership subscription"
            icon={<CardIcon />}
          />
          <HomeActionButton
            to="/contribute"
            title="Contribute"
            description="Make a one-off contribution or donation"
            icon={<HeartHandIcon />}
          />
          <HomeActionButton
            to="/advertise"
            title="Advertise"
            description="Submit an advertisement for the circular or directory"
            icon={<MegaphoneIcon />}
          />
        </div>
      </div>
    </Layout>
  )
}
