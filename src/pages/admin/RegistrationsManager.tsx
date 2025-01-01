import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { toast } from "sonner";
import { Plus, ChevronDown } from "lucide-react";
import { format } from "date-fns";

interface ParticipantForm {
  first_name: string; last_name: string; email: string; age: string;
  phone: string; address: string; town: string; country: string;
  race_category_id: string;
}

const emptyParticipant: ParticipantForm = { first_name: "", last_name: "", email: "", age: "", phone: "", address: "", town: "", country: "Switzerland", race_category_id: "" };

const RegistrationsManager = () => {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [participants, setParticipants] = useState<ParticipantForm[]>([{ ...emptyParticipant }]);

  const { data: registrations, isLoading } = useQuery({
    queryKey: ["registrations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("registrations")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: allParticipants } = useQuery({
    queryKey: ["registration_participants"],
    queryFn: async () => {
      const { data, error } = await supabase.from("registration_participants").select("*, race_categories(name_en)");
      if (error) throw error;
      return data;
    },
  });

  const { data: categories } = useQuery({
    queryKey: ["race_categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("race_categories").select("*").eq("is_active", true);
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data: reg, error: regErr } = await supabase
        .from("registrations")
        .insert({ contact_email: contactEmail, contact_phone: contactPhone || null, total_participants: participants.length })
        .select()
        .single();
      if (regErr) throw regErr;

      const parts = participants.map((p, i) => ({
        registration_id: reg.id,
        first_name: p.first_name, last_name: p.last_name, email: p.email,
        age: parseInt(p.age), phone: p.phone || null, address: p.address || null,
        town: p.town || null, country: p.country, race_category_id: p.race_category_id,
        is_primary: i === 0,
      }));
      const { error: partErr } = await supabase.from("registration_participants").insert(parts);
      if (partErr) throw partErr;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["registrations"] });
      queryClient.invalidateQueries({ queryKey: ["registration_participants"] });
      setDialogOpen(false);
      setContactEmail(""); setContactPhone("");
      setParticipants([{ ...emptyParticipant }]);
      toast.success("Registration created!");
    },
    onError: (e) => toast.error(e.message),
  });

  const updatePart = (index: number, field: keyof ParticipantForm, value: string) => {
    const updated = [...participants];
    updated[index] = { ...updated[index], [field]: value };
    setParticipants(updated);
  };

  const getParticipants = (regId: string) => allParticipants?.filter((p) => p.registration_id === regId) ?? [];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-foreground">Registrations</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />Add Registration</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>New Registration</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Contact Email *</Label><Input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} /></div>
                <div><Label>Contact Phone</Label><Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} /></div>
              </div>

              {participants.map((p, i) => (
                <div key={i} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-foreground">Participant {i + 1} {i === 0 && "(Primary)"}</h4>
                    {i > 0 && <Button variant="destructive" size="sm" onClick={() => setParticipants(participants.filter((_, idx) => idx !== i))}>Remove</Button>}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>First Name *</Label><Input value={p.first_name} onChange={(e) => updatePart(i, "first_name", e.target.value)} /></div>
                    <div><Label>Last Name *</Label><Input value={p.last_name} onChange={(e) => updatePart(i, "last_name", e.target.value)} /></div>
                    <div><Label>Email *</Label><Input value={p.email} onChange={(e) => updatePart(i, "email", e.target.value)} /></div>
                    <div><Label>Age *</Label><Input type="number" value={p.age} onChange={(e) => updatePart(i, "age", e.target.value)} /></div>
                    <div><Label>Phone</Label><Input value={p.phone} onChange={(e) => updatePart(i, "phone", e.target.value)} /></div>
                    <div><Label>Country</Label><Input value={p.country} onChange={(e) => updatePart(i, "country", e.target.value)} /></div>
                    <div><Label>Town</Label><Input value={p.town} onChange={(e) => updatePart(i, "town", e.target.value)} /></div>
                    <div><Label>Address</Label><Input value={p.address} onChange={(e) => updatePart(i, "address", e.target.value)} /></div>
                  </div>
                  <div>
                    <Label>Race Category *</Label>
                    <Select value={p.race_category_id} onValueChange={(v) => updatePart(i, "race_category_id", v)}>
                      <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                      <SelectContent>
                        {categories?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name_en}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ))}

              <Button variant="outline" className="w-full" onClick={() => setParticipants([...participants, { ...emptyParticipant }])}>
                <Plus className="h-4 w-4 mr-2" />Add Participant
              </Button>
              <Button className="w-full" onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>
                {createMutation.isPending ? "Creating..." : "Create Registration"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? <p className="text-muted-foreground">Loading...</p> : (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Contact Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Participants</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {registrations?.map((reg) => {
                const parts = getParticipants(reg.id);
                return (
                  <TableRow key={reg.id}>
                    <TableCell className="font-medium">{reg.contact_email}</TableCell>
                    <TableCell>{reg.contact_phone || "—"}</TableCell>
                    <TableCell>{reg.total_participants}</TableCell>
                    <TableCell>
                      <span className={`text-xs px-2 py-1 rounded-full ${reg.status === "confirmed" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}>
                        {reg.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{format(new Date(reg.created_at), "dd MMM yyyy")}</TableCell>
                    <TableCell>
                      {parts.length > 0 && (
                        <Accordion type="single" collapsible>
                          <AccordionItem value="details" className="border-0">
                            <AccordionTrigger className="py-0 text-sm text-primary hover:no-underline">
                              View ({parts.length})
                            </AccordionTrigger>
                            <AccordionContent>
                              <div className="space-y-2 pt-2">
                                {parts.map((p: any) => (
                                  <div key={p.id} className="text-xs bg-muted p-2 rounded">
                                    <span className="font-medium">{p.first_name} {p.last_name}</span> — {p.email} — Age: {p.age} — {(p as any).race_categories?.name_en || "N/A"}
                                    {p.is_primary && <span className="ml-2 text-primary font-semibold">(Primary)</span>}
                                  </div>
                                ))}
                              </div>
                            </AccordionContent>
                          </AccordionItem>
                        </Accordion>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              {registrations?.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No registrations yet.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default RegistrationsManager;
