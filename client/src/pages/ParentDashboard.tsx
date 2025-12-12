import { useState } from 'react';
import { 
  FileText, 
  FlaskConical, 
  Upload, 
  Download, 
  Trash2, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  CreditCard,
  Calendar as CalendarIcon,
  MessageSquare,
  Send,
  Plus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import Layout from '@/components/layout/Layout';
import { MOCK_CHILDREN, MOCK_DOCUMENTS, MOCK_LAB_TESTS, MOCK_TIMELINE, CURRENT_USER } from '@/lib/mockData';
import { format } from 'date-fns';

export default function ParentDashboard() {
  const [activeChild, setActiveChild] = useState(MOCK_CHILDREN[0]);
  const [documents, setDocuments] = useState(MOCK_DOCUMENTS);
  
  // Filter data for active child
  const childDocs = documents.filter(d => d.childId === activeChild.id);
  const childLabs = MOCK_LAB_TESTS.filter(l => l.childId === activeChild.id);
  const childTimeline = MOCK_TIMELINE.filter(t => t.childId === activeChild.id);

  const handleUpload = () => {
    // Simulating upload
    const newDoc = {
      id: `d${Date.now()}`,
      childId: activeChild.id,
      name: 'New_Upload.pdf',
      type: 'pdf' as const,
      category: 'Medical Records' as const,
      date: new Date().toISOString(),
      size: '1.2 MB',
      status: 'Pending' as const
    };
    setDocuments([newDoc, ...documents]);
  };

  return (
    <Layout currentRole="parent">
      <div className="space-y-8">
        {/* Child Selector & Profile Header */}
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold tracking-tight text-foreground">Dashboard</h1>
            <p className="text-muted-foreground mt-1">Welcome back, {CURRENT_USER.name}</p>
          </div>
          
          <div className="flex items-center gap-3 bg-card p-1.5 rounded-xl border shadow-sm">
            {MOCK_CHILDREN.map(child => (
              <button
                key={child.id}
                onClick={() => setActiveChild(child)}
                className={`
                  flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all
                  ${activeChild.id === child.id 
                    ? 'bg-primary text-primary-foreground shadow-sm' 
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'}
                `}
              >
                <Avatar className="h-6 w-6">
                  <AvatarImage src={child.avatar} />
                  <AvatarFallback>{child.firstName[0]}</AvatarFallback>
                </Avatar>
                {child.firstName}
              </button>
            ))}
          </div>
        </div>

        {/* Child Profile Summary */}
        <Card className="bg-gradient-to-br from-primary/5 to-transparent border-primary/20">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-6 items-start">
              <Avatar className="h-20 w-20 border-4 border-background shadow-lg">
                <AvatarImage src={activeChild.avatar} />
                <AvatarFallback className="text-xl">{activeChild.firstName[0]}</AvatarFallback>
              </Avatar>
              
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold font-heading">{activeChild.firstName} {activeChild.lastName}</h2>
                  <Badge variant="outline" className="bg-background/50 backdrop-blur-sm">
                    {activeChild.stage} Stage
                  </Badge>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 text-sm">
                  <div>
                    <span className="text-muted-foreground block text-xs uppercase tracking-wider">Date of Birth</span>
                    <span className="font-medium">{format(new Date(activeChild.dob), 'MMMM d, yyyy')}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-xs uppercase tracking-wider">Diagnosis</span>
                    <span className="font-medium">{activeChild.diagnosis}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-xs uppercase tracking-wider">Next Step</span>
                    <span className="font-medium text-primary">Follow-up Consultation</span>
                  </div>
                </div>
              </div>
              
              <div className="w-full md:w-auto flex flex-col gap-2">
                <Button className="w-full shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 transition-all">
                  Book Consultation
                </Button>
                <div className="text-xs text-center text-muted-foreground">
                  2 credits remaining
                </div>
                <Progress value={66} className="h-1.5 w-full" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Main Content Tabs */}
        <Tabs defaultValue="documents" className="space-y-6">
          <TabsList className="bg-card border p-1 h-auto grid grid-cols-2 md:grid-cols-4 gap-1 w-full md:w-auto">
            <TabsTrigger value="documents" className="gap-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary">
              <FileText className="h-4 w-4" /> Documents
            </TabsTrigger>
            <TabsTrigger value="labs" className="gap-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary">
              <FlaskConical className="h-4 w-4" /> Lab Tests
            </TabsTrigger>
            <TabsTrigger value="timeline" className="gap-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary">
              <Clock className="h-4 w-4" /> Timeline
            </TabsTrigger>
            <TabsTrigger value="messages" className="gap-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary">
              <MessageSquare className="h-4 w-4" /> Messages
            </TabsTrigger>
          </TabsList>

          {/* Documents Tab */}
          <TabsContent value="documents" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Medical Records & Reports</h3>
              <Button onClick={handleUpload} variant="outline" className="gap-2 border-dashed">
                <Upload className="h-4 w-4" /> Upload Document
              </Button>
            </div>
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {childDocs.map((doc) => (
                <Card key={doc.id} className="group hover:border-primary/50 transition-colors">
                  <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                    <div className="p-2 bg-primary/10 rounded-lg text-primary">
                      <FileText className="h-5 w-5" />
                    </div>
                    {doc.status === 'Reviewed' ? (
                      <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-200">Reviewed</Badge>
                    ) : (
                      <Badge variant="secondary" className="bg-amber-50 text-amber-700 border-amber-200">Pending</Badge>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="font-semibold truncate mb-1" title={doc.name}>{doc.name}</div>
                    <div className="text-xs text-muted-foreground flex justify-between">
                      <span>{format(new Date(doc.date), 'MMM d, yyyy')}</span>
                      <span>{doc.size}</span>
                    </div>
                    <div className="mt-2 text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded inline-block">
                      {doc.category}
                    </div>
                  </CardContent>
                  <CardFooter className="pt-0 flex justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive hover:text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </CardFooter>
                </Card>
              ))}
              
              {/* Upload Placeholder */}
              <button onClick={handleUpload} className="flex flex-col items-center justify-center gap-4 border-2 border-dashed rounded-xl p-6 hover:bg-muted/50 transition-colors text-muted-foreground hover:text-primary hover:border-primary/50 h-full min-h-[180px]">
                <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
                  <Plus className="h-6 w-6" />
                </div>
                <span className="font-medium text-sm">Upload New File</span>
              </button>
            </div>
          </TabsContent>

          {/* Lab Tests Tab */}
          <TabsContent value="labs" className="space-y-4">
            <h3 className="text-lg font-semibold">Ordered Lab Tests</h3>
            <div className="rounded-xl border bg-card overflow-hidden">
              {childLabs.map((lab, index) => (
                <div key={lab.id} className={`p-4 flex flex-col md:flex-row items-center justify-between gap-4 ${index !== childLabs.length - 1 ? 'border-b' : ''}`}>
                  <div className="flex items-center gap-4 flex-1">
                    <div className={`p-2 rounded-full ${
                      lab.status === 'Completed' ? 'bg-emerald-100 text-emerald-600' :
                      lab.status === 'Booked' ? 'bg-blue-100 text-blue-600' :
                      'bg-amber-100 text-amber-600'
                    }`}>
                      <FlaskConical className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-semibold">{lab.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {lab.date ? `Date: ${format(new Date(lab.date), 'PPP')}` : 'Action Required'}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <Badge variant="outline" className={`
                      ${lab.status === 'Completed' ? 'border-emerald-200 text-emerald-700 bg-emerald-50' :
                        lab.status === 'Booked' ? 'border-blue-200 text-blue-700 bg-blue-50' :
                        'border-amber-200 text-amber-700 bg-amber-50'}
                    `}>
                      {lab.status}
                    </Badge>
                    
                    {lab.status === 'Pending' && (
                      <Button size="sm" className="gap-2">
                        <CreditCard className="h-4 w-4" /> Pay ${lab.price}
                      </Button>
                    )}
                    {lab.status === 'Completed' && (
                      <Button size="sm" variant="outline" className="gap-2">
                        <Download className="h-4 w-4" /> Results
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Timeline Tab */}
          <TabsContent value="timeline">
            <Card>
              <CardHeader>
                <CardTitle>Care Timeline</CardTitle>
                <CardDescription>Recent activity and milestones</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="relative pl-6 border-l-2 border-muted space-y-8">
                  {childTimeline.map((item) => (
                    <div key={item.id} className="relative">
                      <div className={`absolute -left-[31px] top-0 h-6 w-6 rounded-full border-2 border-background flex items-center justify-center
                        ${item.type === 'consultation' ? 'bg-purple-100 text-purple-600' :
                          item.type === 'lab' ? 'bg-blue-100 text-blue-600' :
                          'bg-emerald-100 text-emerald-600'}
                      `}>
                        {item.type === 'consultation' && <CalendarIcon className="h-3 w-3" />}
                        {item.type === 'lab' && <FlaskConical className="h-3 w-3" />}
                        {item.type === 'document' && <FileText className="h-3 w-3" />}
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground font-medium">
                          {format(new Date(item.date), 'MMM d, h:mm a')}
                        </span>
                        <h4 className="font-semibold mt-0.5">{item.title}</h4>
                        <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Messages Tab */}
          <TabsContent value="messages" className="h-[500px] flex flex-col">
            <Card className="flex-1 flex flex-col h-full overflow-hidden">
              <div className="border-b p-4 flex items-center justify-between bg-muted/30">
                 <div className="flex items-center gap-3">
                   <Avatar className="h-10 w-10">
                     <AvatarImage src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=150" />
                     <AvatarFallback>DC</AvatarFallback>
                   </Avatar>
                   <div>
                     <div className="font-semibold">Dr. Emily Chen</div>
                     <div className="text-xs text-muted-foreground">Specialist • Online</div>
                   </div>
                 </div>
                 <Button variant="ghost" size="icon">
                   <AlertCircle className="h-5 w-5 text-muted-foreground" />
                 </Button>
              </div>
              
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-4">
                   <div className="flex gap-3">
                     <Avatar className="h-8 w-8 mt-1">
                       <AvatarImage src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=150" />
                       <AvatarFallback>DC</AvatarFallback>
                     </Avatar>
                     <div className="bg-muted p-3 rounded-2xl rounded-tl-none max-w-[80%] text-sm">
                       <p>Hello Sarah, I've reviewed Leo's latest lab results. Everything looks stable, but I'd like to discuss the Vitamin D levels during our next consultation.</p>
                       <span className="text-[10px] text-muted-foreground mt-1 block">Yesterday 2:30 PM</span>
                     </div>
                   </div>
                   
                   <div className="flex gap-3 flex-row-reverse">
                     <Avatar className="h-8 w-8 mt-1">
                       <AvatarImage src={CURRENT_USER.avatar} />
                       <AvatarFallback>SM</AvatarFallback>
                     </Avatar>
                     <div className="bg-primary text-primary-foreground p-3 rounded-2xl rounded-tr-none max-w-[80%] text-sm">
                       <p>Thanks Dr. Chen. I'll book a slot for next week. Should we change his supplements in the meantime?</p>
                       <span className="text-[10px] text-primary-foreground/70 mt-1 block">Yesterday 3:15 PM</span>
                     </div>
                   </div>
                </div>
              </ScrollArea>
              
              <div className="p-4 border-t bg-muted/30">
                <div className="flex gap-2">
                  <Button variant="ghost" size="icon">
                    <Upload className="h-5 w-5 text-muted-foreground" />
                  </Button>
                  <Input placeholder="Type a message..." className="bg-background border-muted" />
                  <Button size="icon">
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
