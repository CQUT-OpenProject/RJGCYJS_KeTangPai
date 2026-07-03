# 软件工程与计算Ⅱ

## 已实现功能
### 老师端

1. 创建课程
2. 加入课程
3. 置顶课程
4. 归档
5. 为学生归档
6. 更新、停用加课码
7. 课程成员管理
8. 添加章节（仅有空壳）
9. 添加作业：支持富文本编辑（不完全支持）、上传文件
10. 作业详情查看学生完成情况
11. 作业批阅、预览、打分、打回
12. 资料上传、发布
13. 用户设置
14. 下载允许下载的文件

### 学生端
1. 加入课程
2. 置顶课程
3. 归档
4. 完成作业
5. 预览作业文件
6. 作业评论
7. 查看资料
8. 用户设置
9. 下载允许下载的文件

## 页面预览

![添加文件](./Front_end/sampleImages/addFile.png)

![AI功能](./Front_end/sampleImages/AI.png)

![课程详情](./Front_end/sampleImages/courseDetail.png)

![课程成员管理](./Front_end/sampleImages/courseMember.png)

![创建课程](./Front_end/sampleImages/createCourse.png)

![主页面](./Front_end/sampleImages/homePage.png)

![添加作业](./Front_end/sampleImages/homeworkAdd.png)

![批阅作业](./Front_end/sampleImages/homeworkCheck.png)

![作业详情](./Front_end/sampleImages/homeworkDetail.png)

![作业查看（学生）](./Front_end/sampleImages/homeworkView.png)

![登录](./Front_end/sampleImages/login.png)

![注册](./Front_end/sampleImages/register.png)

![老师主页](./Front_end/sampleImages/teacherHomePage.png)

![用户设置](./Front_end/sampleImages/userSettings.png)

## 运行
1. 在[Back_end/src/main/resources/application.yml](Back_end/src/main/resources/application.yml)修改数据库选项
2. 手动建立`xinke`表，将[Back_end/src/main/resources/db/schema.sql](Back_end/src/main/resources/db/schema.sql)文件运行以初始化数据库。程序不会主动初始化数据库
3. 设置AI的 `API Key`。当前默认为 `deepseek`，但理应兼容所有 `OpenAI` 格式的AI（可选，不填写不会影响到程序除了AI部分正常运行）
4. 运行[一键启动脚本](start.bat)

### 手动运行
#### 前端
```bash
cd ./Front_end
npm install
npm install dev
```

#### 后端
```bash
cd ./Back_end
mvn spring-boot:run
```