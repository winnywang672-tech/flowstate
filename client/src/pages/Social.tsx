import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Users, Trophy, Heart, Tag, Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Social() {
  const queryClient = useQueryClient();
  const { data: posts, isLoading: postsLoading } = useQuery({ queryKey: ["/api/social/posts"] });
  const { data: leaderboard, isLoading: lbLoading } = useQuery({ queryKey: ["/api/social/leaderboard"] });

  const likeMutation = useMutation({
    mutationFn: async (postId: number) => {
      const res = await fetch(`/api/social/posts/${postId}/like`, { method: "POST", credentials: "include" });
      if (!res.ok) throw new Error("Like failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/social/posts"] });
    },
  });

  return (
    <div className="max-w-5xl mx-auto w-full px-6 py-12">
      <h1 className="text-4xl font-display font-bold mb-8" data-testid="text-social-title">社交圈</h1>
      
      <Tabs defaultValue="feed" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8">
          <TabsTrigger value="feed" data-testid="tab-feed">动态广场</TabsTrigger>
          <TabsTrigger value="leaderboard" data-testid="tab-leaderboard">排行榜 (Top 50)</TabsTrigger>
        </TabsList>
        
        <TabsContent value="feed">
          <div className="grid gap-6">
            {postsLoading && (
              <div className="text-center py-12 text-muted-foreground">加载中...</div>
            )}
            {!postsLoading && (!posts || posts.length === 0) && (
              <div className="text-center py-12 text-muted-foreground">
                还没有动态，完成一次锻炼后会自动发布！
              </div>
            )}
            {posts?.map((post: any) => (
              <motion.div 
                key={post.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Card className="rounded-[2rem]" data-testid={`card-post-${post.id}`}>
                  <CardHeader className="flex flex-row items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Users className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">用户 {post.userId}</CardTitle>
                      <p className="text-sm text-muted-foreground">{new Date(post.createdAt).toLocaleString("zh-CN")}</p>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="mb-4 text-foreground/90">{post.content}</p>
                    <div className="bg-primary/5 p-4 rounded-2xl mb-4 flex flex-wrap gap-3 text-sm">
                      <span className="inline-flex items-center gap-1">
                        <Zap className="w-4 h-4 text-primary" /> {post.workoutStats?.duration || 0} 分钟
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Tag className="w-4 h-4 text-primary" /> {post.workoutStats?.exercises || 0} 个动作
                      </span>
                      {post.workoutStats?.muscleGroups?.map((m: string, i: number) => (
                        <span key={i} className="px-2 py-0.5 rounded-full bg-secondary text-xs font-medium">
                          {m === "lower_body" ? "下肢" : m === "upper_body" ? "上肢" : m === "core" ? "核心" : m === "full_body" ? "全身" : m}
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-4">
                      <button 
                        data-testid={`button-like-${post.id}`}
                        onClick={() => likeMutation.mutate(post.id)}
                        disabled={likeMutation.isPending}
                        className="flex items-center gap-1.5 text-muted-foreground hover:text-red-500 transition-colors group"
                      >
                        <Heart className="w-4 h-4 group-hover:fill-red-500 transition-all" /> 
                        <span className="font-medium">{post.likes}</span>
                      </button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </TabsContent>
        
        <TabsContent value="leaderboard">
          <Card className="rounded-[2rem]">
            <CardContent className="p-0">
              {lbLoading && (
                <div className="text-center py-12 text-muted-foreground">加载中...</div>
              )}
              {leaderboard?.map((user: any, index: number) => (
                <div key={user.id} className="flex items-center justify-between p-6 border-b last:border-0" data-testid={`row-leaderboard-${index}`}>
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
