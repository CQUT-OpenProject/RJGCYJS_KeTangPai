package com.xinke.classroom.service;

import com.xinke.classroom.dto.AttendanceRequest;
import com.xinke.classroom.dto.QuestionRequest;
import com.xinke.classroom.dto.RushRequest;
import com.xinke.classroom.dto.StartClassRequest;
import com.xinke.classroom.vo.AttendanceVO;
import com.xinke.classroom.vo.BlackboardVO;
import com.xinke.classroom.vo.ClassStartVO;
import com.xinke.classroom.vo.LiveVO;
import com.xinke.classroom.vo.QuestionVO;
import com.xinke.classroom.vo.RecordVO;
import com.xinke.classroom.vo.RushVO;

public interface ClassroomService {

    ClassStartVO start(String authorization, StartClassRequest request);

    AttendanceVO attendance(String authorization, String courseId, AttendanceRequest request);

    QuestionVO question(String authorization, String courseId, QuestionRequest request);

    RushVO rush(String authorization, String courseId, RushRequest request);

    BlackboardVO blackboard(String authorization, String courseId);

    LiveVO live(String authorization, String courseId);

    RecordVO record(String authorization, String courseId);
}

