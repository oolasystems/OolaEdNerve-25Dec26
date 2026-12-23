import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@/shared/lib/api-client", () => import("@/test/mocks/api-client"));
import apiClient from "@/shared/lib/api-client";
import { externalExaminerService } from "./external-examiner-service";
const get=vi.mocked(apiClient.get); const post=vi.mocked(apiClient.post); const patch=vi.mocked(apiClient.patch);
describe("externalExaminerService",()=>{
 beforeEach(()=>vi.clearAllMocks());
 it("loads examiner directory and assignment register",async()=>{const payload={examiners:[],assignments:[]};get.mockResolvedValueOnce({data:payload});await expect(externalExaminerService.list()).resolves.toEqual(payload);expect(get).toHaveBeenCalledWith("/external-examiners");});
 it("creates examiner and assessment assignment",async()=>{post.mockResolvedValueOnce({data:{examiner:{id:1}}}).mockResolvedValueOnce({data:{assignment:{id:2}}});await externalExaminerService.createExaminer({name:"Dr A",email:"a@example.edu"});await externalExaminerService.createAssignment({examiner_id:1,title:"Viva"});expect(post).toHaveBeenNthCalledWith(1,"/external-examiners",{name:"Dr A",email:"a@example.edu"});expect(post).toHaveBeenNthCalledWith(2,"/external-examiner-assignments",{examiner_id:1,title:"Viva"});});
 it("invokes workflow transitions and claim processing",async()=>{post.mockResolvedValueOnce({data:{}});patch.mockResolvedValueOnce({data:{}});await externalExaminerService.transition(8,"invite");await externalExaminerService.updateClaim(8,{claim_status:"paid"});expect(post).toHaveBeenCalledWith("/external-examiner-assignments/8/invite");expect(patch).toHaveBeenCalledWith("/external-examiner-assignments/8/claim",{claim_status:"paid"});});
 it("supports examiner deactivation, assignment updates and invitation responses",async()=>{const del=vi.mocked(apiClient.delete);patch.mockResolvedValueOnce({data:{}});post.mockResolvedValueOnce({data:{}});del.mockResolvedValueOnce({data:{}});await externalExaminerService.updateAssignment(3,{venue:"Hall A"});await externalExaminerService.respondToInvitation(3,"accepted");await externalExaminerService.deactivateExaminer(2);expect(patch).toHaveBeenCalledWith("/external-examiner-assignments/3",{venue:"Hall A"});expect(post).toHaveBeenCalledWith("/external-examiner-assignments/3/respond",{response:"accepted",note:undefined});expect(del).toHaveBeenCalledWith("/external-examiners/2");});
});
