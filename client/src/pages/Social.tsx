import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Users, Trophy, MessageSquare, Heart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Social() {
  const { data: posts } = useQuery({ queryKey: ["/api/social/posts"] });
  const { data: leaderboard } = useQuery({ queryKey: ["/api/social/leaderboard"] });

  return (
    <div className="max-w-5xl mx-auto w-full px-6 py-12">
      <h1 className="text-4xl font-display font-bold mb-8">社交圈</h1>
      
      <Tabs defaultValue="feed" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8">
          <TabsTrigger value="feed">动态广场</TabsTrigger>
          <TabsTrigger value="leaderboard">排行榜 (Top 50)</TabsTrigger>
        </TabsList>
        
        <TabsContent value="feed">
          <div className="grid gap-6">
            {posts?.map((post: any) => (
              <Card key={post.id} className="rounded-[2rem]">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Users className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">用户 {post.userId}</CardTitle>
                    <p className="text-sm text-muted-foreground">{new Date(post.createdAt).toLocaleString()}</p>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="mb-4">{post.content}</p>
                  <div className="bg-primary/5 p-4 rounded-2xl mb-4 flex gap-4 text-sm">
                    <span>⏱ {post.workoutStats.duration} 分钟</span>
                    <span>🔥 {post.workoutStats.exercises} 个动作</span>
                  </div>
                  <div className="flex gap-4">
                    <button className="flex items-center gap-1 text-muted-foreground hover:text-primary transition-colors">
                      <Heart className="w-4 h-4" /> {post.likes}
                    </button>
                    <button className="flex items-center gap-1 text-muted-foreground hover:text-primary transition-colors">
                      <MessageSquare className="w-4 h-4" /> 评论
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
        
        <TabsContent value="leaderboard">
          <Card className="rounded-[2rem]">
            <CardContent className="p-0">
              {leaderboard?.map((user: any, index: number) => (
                <div key={user.id} className="flex items-center justify-between p-6 border-b last:border-0">
                  <div className="flex items-center gap-4">
                    <span className="text-2xl font-display font-bold text-muted-foreground/50 w-8">
                      {index + 1}
                    </span>
                    <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                      <Users className="w-5 h-5" />
                    </div>
                    <span className="font-bold">{user.username}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-yellow-500" />
                    <span className="font-mono">{user.streak} 天连续达标</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
